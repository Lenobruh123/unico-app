import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DEMO_USERS,
  KNOSPAY_FEE_RATE,
  LISTING_IMAGES_BUCKET,
  SEED_DATA,
  STUDENT_CARDS_BUCKET,
  UNVERIFIED_ORDER_LIMIT,
  checkDatabaseHealth,
  createOrdersRelational,
  deleteListingRelational,
  insertListingRelational,
  insertMessageRelational,
  insertReviewRelational,
  isSupabaseEnabled,
  readRelationalDb,
  recordStudentVerification,
  registerUserRelational,
  resetRelationalDb,
  toUuid,
  updateListingRelational,
  updateOrderRelational,
  updateUserPasswordRelational,
  updateUserProfileRelational,
  updateUserVerificationRelational
} from './db.js';
import {
  extractBearerToken,
  hashPassword,
  sanitizeUser,
  signSessionToken,
  verifyPassword,
  verifySessionToken
} from './auth.js';
import {
  UPLOAD_DIR,
  clearAllUploadedFiles,
  persistListingImage,
  persistStudentCardImage,
  removeListingImage,
  upload
} from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_LOCAL_TURBO_MODE =
  process.env.UNICO_LOCAL_MODE === '1' ||
  String(process.env.UNICO_LOCAL_MODE || '').toLowerCase() === 'true';
const LOCAL_DB_FILE = process.env.UNICO_LOCAL_DB_FILE
  ? path.resolve(process.env.UNICO_LOCAL_DB_FILE)
  : path.join(
      __dirname,
      IS_LOCAL_TURBO_MODE ? 'unico-local-turbo.json' : 'unico-data.json'
    );

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 4000;

const STATE_CACHE_TTL_MS = 45000;
let cachedState = null;
let cachedStateAt = 0;
let inflightStatePromise = null;
let localMemDb = null;
let localWriteChain = Promise.resolve();

function invalidateStateCache() {
  cachedState = null;
  cachedStateAt = 0;
}

const DEFAULT_ALLOWED_ORIGINS = [
  'https://lenobruh123.github.io',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173'
];
const ALLOWED_ORIGINS = new Set(
  [
    ...DEFAULT_ALLOWED_ORIGINS,
    ...String(process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  ].map((o) => o.replace(/\/+$/, ''))
);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/+$/, '');
      if (ALLOWED_ORIGINS.has(clean)) return callback(null, true);
      const err = new Error('Origin không được phép truy cập API này.');
      err.statusCode = 403;
      return callback(err);
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);
app.use(express.json({ limit: '1mb' }));

function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 60, message = 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.' }) {
  const buckets = new Map();
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of buckets.entries()) {
      if (v.resetAt <= now) buckets.delete(k);
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  cleanup.unref?.();
  return (req, res, next) => {
    const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
    const now = Date.now();
    const entry = buckets.get(ip);
    if (!entry || entry.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: message });
    }
    return next();
  };
}

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: IS_LOCAL_TURBO_MODE ? 500 : 25,
  message: 'Quá nhiều yêu cầu đăng nhập/đăng ký. Vui lòng thử lại sau 15 phút.'
});
const writeRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: IS_LOCAL_TURBO_MODE ? 2000 : 120,
  message: 'Bạn gửi yêu cầu quá nhanh. Vui lòng chờ một lát rồi thử lại.'
});

app.use((req, res, next) => {
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
    res.on('finish', () => {
      if (res.statusCode < 400 && !res.locals?.cacheUpdatedInPlace) {
        invalidateStateCache();
      }
    });
  }
  next();
});
app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/products', express.static(path.join(__dirname, '..', 'public', 'products')));

function readLocalFallbackDb() {
  if (localMemDb) return localMemDb;
  if (!fs.existsSync(LOCAL_DB_FILE)) {
    fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf8');
  }
  const parsed = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, 'utf8'));
  localMemDb = {
    users: Array.isArray(parsed.users) ? parsed.users : [...DEMO_USERS],
    listings: Array.isArray(parsed.listings) ? parsed.listings : [],
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : []
  };
  return localMemDb;
}

function writeLocalFallbackDb(data) {
  localMemDb = data;
  invalidateStateCache();
  const serialized = JSON.stringify(data, null, 2);
  localWriteChain = localWriteChain
    .then(() => fs.promises.writeFile(LOCAL_DB_FILE, serialized, 'utf8'))
    .catch((err) => console.error('[UniCo Local DB] Ghi file thất bại:', err.message));
}

const PAYMENT_TIMEOUT_MS = 30 * 60 * 1000;
let expireUnpaidPromise = null;

function getOrderPaymentDeadline(ord) {
  if (!ord || ord.status !== 'awaiting_payment') return null;
  if (ord.paymentExpiresAt) {
    const ts = new Date(ord.paymentExpiresAt).getTime();
    if (Number.isFinite(ts) && ts > 0) return ts;
  }
  if (ord.paymentPayload?.expiresAt) {
    const ts = new Date(ord.paymentPayload.expiresAt).getTime();
    if (Number.isFinite(ts) && ts > 0) return ts;
  }
  const createdTs = new Date(ord.createdAt || 0).getTime();
  if (!Number.isFinite(createdTs) || createdTs <= 0) return null;
  return createdTs + PAYMENT_TIMEOUT_MS;
}

async function expireUnpaidOrders(db) {
  if (!db || !Array.isArray(db.orders) || db.orders.length === 0) return db;
  const nowMs = Date.now();
  const expiredIndices = [];
  for (let i = 0; i < db.orders.length; i += 1) {
    const ord = db.orders[i];
    const deadline = getOrderPaymentDeadline(ord);
    if (deadline && deadline <= nowMs) {
      expiredIndices.push(i);
    }
  }
  if (expiredIndices.length === 0) return db;
  if (expireUnpaidPromise) {
    await expireUnpaidPromise;
    return db;
  }

  expireUnpaidPromise = (async () => {
    const nowIso = new Date().toISOString();
    let changed = false;
    for (const idx of expiredIndices) {
      const ord = db.orders[idx];
      if (!ord || ord.status !== 'awaiting_payment') continue;
      const deadline = getOrderPaymentDeadline(ord);
      if (!deadline || deadline > Date.now()) continue;

      ord.status = 'cancelled';
      ord.escrowStatus = 'none';
      ord.updatedAt = nowIso;
      ord.autoCancelledAt = nowIso;
      ord.cancelReason = 'Quá hạn 30 phút chưa chuyển khoản thanh toán';
      ord.statusHistory = Array.isArray(ord.statusHistory) ? [...ord.statusHistory] : [];
      ord.statusHistory.push({
        status: 'cancelled',
        actorRole: 'system',
        at: nowIso,
        note: 'Hệ thống tự động hủy do quá hạn 30 phút chưa chuyển khoản'
      });

      if (!ord.stockRestored) {
        for (const bought of ord.items || []) {
          const found = (db.listings || []).find((l) => l.id === bought.id || l._uuid === bought.id);
          if (found && found.type === '2hand') {
            const nextStock = (typeof found.stock === 'number' ? found.stock : 0) + (Number(bought.qty) || 1);
            found.stock = nextStock;
            if (isSupabaseEnabled()) {
              await updateListingRelational(found, { stock: nextStock });
            }
          }
        }
        ord.stockRestored = true;
      }

      if (isSupabaseEnabled()) {
        await updateOrderRelational(ord);
      }
      changed = true;
    }

    if (changed && !isSupabaseEnabled()) {
      writeLocalFallbackDb(db);
    }
  })()
    .catch((err) => {
      console.error('[UniCo Auto-Cancel] Lỗi tự hủy đơn quá hạn:', err.message);
    })
    .finally(() => {
      expireUnpaidPromise = null;
    });

  await expireUnpaidPromise;
  return db;
}

async function loadState({ fresh = false } = {}) {
  if (!isSupabaseEnabled()) {
    const localDb = readLocalFallbackDb();
    await expireUnpaidOrders(localDb);
    return localDb;
  }
  const now = Date.now();
  if (!fresh && cachedState && now - cachedStateAt < STATE_CACHE_TTL_MS) {
    await expireUnpaidOrders(cachedState);
    return cachedState;
  }
  if (inflightStatePromise) {
    const data = await inflightStatePromise;
    await expireUnpaidOrders(data);
    return data;
  }
  inflightStatePromise = readRelationalDb()
    .then((data) => {
      cachedState = data;
      cachedStateAt = Date.now();
      return data;
    })
    .finally(() => {
      inflightStatePromise = null;
    });
  const data = await inflightStatePromise;
  await expireUnpaidOrders(data);
  return data;
}

function resolveUserById(users, rawId) {
  const id = String(rawId || '').trim();
  if (!id) return null;
  const asUuid = toUuid('user', id);
  return users.find((u) => u.id === id || u.id === asUuid) || null;
}

function isSameUserId(a, b) {
  if (!a || !b) return false;
  const sa = String(a).trim();
  const sb = String(b).trim();
  if (sa === sb) return true;
  return toUuid('user', sa) === toUuid('user', sb);
}

function isAdminUser(user) {
  return Boolean(user && (user.isAdmin || user.role === 'admin' || String(user.role || '').toLowerCase().includes('quản trị')));
}

function sanitizeUserRole(rawRole, fallback = 'Học sinh THPT') {
  const clean = String(rawRole || '').trim().slice(0, 60);
  if (!clean) return fallback;
  if (/admin|quản\s*trị/i.test(clean)) return fallback;
  return clean;
}

const EDU_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.edu(\.[a-z]{2})?$/i;
const EDU_OTP_TTL_MS = 5 * 60 * 1000;
const EDU_OTP_COOLDOWN_MS = IS_LOCAL_TURBO_MODE ? 0 : 30 * 1000;
const EDU_OTP_MAX_ATTEMPTS = 5;
const eduOtpStore = new Map();

const eduOtpCleanup = setInterval(() => {
  const now = Date.now();
  for (const [k, v] of eduOtpStore.entries()) {
    if (v.expiresAt <= now) eduOtpStore.delete(k);
  }
}, 60 * 1000);
eduOtpCleanup.unref?.();

const passwordResetOtpStore = new Map();
const passwordResetCleanup = setInterval(() => {
  const now = Date.now();
  for (const [k, v] of passwordResetOtpStore.entries()) {
    if (v.expiresAt <= now) passwordResetOtpStore.delete(k);
  }
}, 60 * 1000);
passwordResetCleanup.unref?.();

function hashOtpCode(code, salt) {
  return crypto.createHmac('sha256', salt).update(String(code)).digest('hex');
}

function verifyOtpCode(inputCode, record) {
  if (!record || !record.codeHash || !record.salt) return false;
  try {
    const candidate = Buffer.from(hashOtpCode(String(inputCode || '').trim(), record.salt), 'hex');
    const expected = Buffer.from(record.codeHash, 'hex');
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

async function deliverEduOtpEmail({ toEmail, code, userName }) {
  const resendKey = String(process.env.RESEND_API_KEY || '').trim();
  const fromEmail = String(process.env.OTP_FROM_EMAIL || 'UniCo eKYC <onboarding@resend.dev>').trim();
  if (!resendKey) {
    return { delivered: false, demoMode: true, provider: 'demo' };
  }
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `[UniCo] Mã xác thực HSSV của bạn là ${code}`,
        html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #eee;border-radius:12px"><h2 style="margin:0 0 12px;color:#14141A">Xác thực tài khoản HSSV UniCo</h2><p style="color:#4A4A5A;font-size:14px;line-height:1.6">Xin chào <strong>${escapeHtml(userName || 'bạn')}</strong>,</p><p style="color:#4A4A5A;font-size:14px;line-height:1.6">Mã OTP 6 chữ số để xác thực email học đường <strong>${escapeHtml(toEmail)}</strong> của bạn là:</p><div style="font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;padding:16px;background:#F7F7FA;border-radius:10px;color:#E05252;margin:16px 0">${escapeHtml(code)}</div><p style="color:#6A6A7D;font-size:12px">Mã có hiệu lực trong 5 phút. Không chia sẻ mã này cho bất kỳ ai.</p></div>`
      })
    });
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      console.warn('[UniCo OTP] Resend API trả lỗi, fallback Demo OTP:', resp.status, errText.slice(0, 200));
      return { delivered: false, demoMode: true, provider: 'demo-fallback' };
    }
    return { delivered: true, demoMode: false, provider: 'resend' };
  } catch (err) {
    console.warn('[UniCo OTP] Không gọi được Resend API, fallback Demo OTP:', err.message);
    return { delivered: false, demoMode: true, provider: 'demo-fallback' };
  }
}

async function deliverPasswordResetOtpEmail({ toEmail, code, userName }) {
  const resendKey = String(process.env.RESEND_API_KEY || '').trim();
  const fromEmail = String(process.env.OTP_FROM_EMAIL || 'UniCo <onboarding@resend.dev>').trim();
  if (!resendKey || !String(toEmail || '').includes('@')) {
    return { delivered: false, demoMode: true, provider: 'demo' };
  }
  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `[UniCo] Mã đặt lại mật khẩu của bạn là ${code}`,
        html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #eee;border-radius:12px"><h2 style="margin:0 0 12px;color:#14141A">Đặt lại mật khẩu UniCo</h2><p style="color:#4A4A5A;font-size:14px;line-height:1.6">Xin chào <strong>${escapeHtml(userName || 'bạn')}</strong>,</p><p style="color:#4A4A5A;font-size:14px;line-height:1.6">Mã OTP 6 chữ số để đặt lại mật khẩu cho tài khoản <strong>${escapeHtml(toEmail)}</strong> của bạn là:</p><div style="font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;padding:16px;background:#F7F7FA;border-radius:10px;color:#E05252;margin:16px 0">${escapeHtml(code)}</div><p style="color:#6A6A7D;font-size:12px">Mã có hiệu lực trong 5 phút. Nếu không phải bạn yêu cầu, hãy bỏ qua email này.</p></div>`
      })
    });
    if (!resp.ok) {
      return { delivered: false, demoMode: true, provider: 'demo-fallback' };
    }
    return { delivered: true, demoMode: false, provider: 'resend' };
  } catch {
    return { delivered: false, demoMode: true, provider: 'demo-fallback' };
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function timingSafeStringEqual(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a ?? '')).digest();
  const hashB = crypto.createHash('sha256').update(String(b ?? '')).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function isSafeImageUrl(url) {
  const s = String(url || '').trim();
  if (!s) return false;
  const lower = s.toLowerCase();
  return (s.startsWith('/') && !s.startsWith('//')) || s.startsWith('./') || lower.startsWith('https://') || lower.startsWith('http://');
}

function makeLocalId(prefix) {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}

function filterOrdersForUser(orders, authUser) {
  if (!authUser) return [];
  if (isAdminUser(authUser)) return orders;
  return orders.filter((ord) => {
    const isBuyer = ord.buyerId && isSameUserId(ord.buyerId, authUser.id);
    const isSeller = Array.isArray(ord.sellerIds) && ord.sellerIds.some((sid) => isSameUserId(sid, authUser.id));
    return isBuyer || isSeller;
  });
}

function filterMessagesForUser(messages, listings, authUser) {
  if (!authUser) return [];
  const listingSellerMap = new Map(listings.map((l) => [l.id, l.sellerId]));
  const nameLower = String(authUser.name || '').trim().toLowerCase();
  return messages.filter((m) => {
    if (m.senderId && isSameUserId(m.senderId, authUser.id)) return true;
    if (m.buyerId && isSameUserId(m.buyerId, authUser.id)) return true;
    if (m.sellerId && isSameUserId(m.sellerId, authUser.id)) return true;
    const listingSeller = listingSellerMap.get(m.listingId);
    if (listingSeller && isSameUserId(listingSeller, authUser.id)) return true;
    if (!m.senderId && !m.buyerId && nameLower && String(m.senderName || '').trim().toLowerCase().startsWith(nameLower)) {
      return true;
    }
    return false;
  });
}

async function resolveAuthenticatedUser(req, db) {
  const token = extractBearerToken(req);
  if (!token) return null;
  const decoded = verifySessionToken(token);
  if (!decoded?.sub) return null;
  return resolveUserById(db.users, decoded.sub);
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.authUser = null;
      return next();
    }
    const decoded = verifySessionToken(token);
    if (!decoded?.sub) {
      req.authUser = null;
      return next();
    }
    const db = await loadState();
    req.authUser = resolveUserById(db.users, decoded.sub);
    return next();
  } catch (err) {
    return next(err);
  }
}

async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản để thực hiện thao tác này.' });
    }
    const decoded = verifySessionToken(token);
    if (!decoded?.sub) {
      return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.' });
    }
    const db = await loadState();
    const user = resolveUserById(db.users, decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'Tài khoản không còn tồn tại. Vui lòng đăng nhập lại.' });
    }
    req.authUser = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.authUser || !isAdminUser(req.authUser)) {
    return res.status(403).json({ error: 'Chức năng này chỉ dành cho Quản trị viên UniCo.' });
  }
  return next();
}

function buildVietQrPayload({ amount, orderCode, safePaymentMode, provider = 'VietQR' }) {
  const bankId = String(process.env.VIETQR_BANK_ID || 'MB').trim();
  const configuredAccountNo = String(process.env.VIETQR_ACCOUNT_NO || '').trim();
  const isDemo = !configuredAccountNo;
  const accountNo = configuredAccountNo || '0123456789';
  const accountName = String(
    process.env.VIETQR_ACCOUNT_NAME ||
      (safePaymentMode === 'knospay_escrow' ? 'KNOSPAY ESCROW UNICO' : 'UNICO MARKETPLACE')
  ).trim();
  const transferContent = `${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'} ${orderCode}`;
  const info = encodeURIComponent(transferContent);
  const accName = encodeURIComponent(accountName);
  const amt = Math.max(1000, Math.round(Number(amount) || 0));
  return {
    provider,
    bankId,
    accountNo,
    accountName,
    qrUrl: `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.png?amount=${amt}&addInfo=${info}&accountName=${accName}`,
    isDemo,
    unconfigured: false,
    transferContent
  };
}

function parseDetailsField(body, type) {
  if (body.details) {
    if (typeof body.details === 'object') return body.details;
    try {
      return JSON.parse(body.details);
    } catch {
      // fallback to flat fields
    }
  }
  if (type === 'service') {
    return {
      turnaround: String(body.turnaround || '24 - 48 giờ').trim(),
      revisions: String(body.revisions || 'Hỗ trợ chỉnh sửa 2 lần').trim(),
      deliveryFormat: String(body.deliveryFormat || 'Bàn giao file online / Google Drive').trim()
    };
  }
  if (type === 'diy') {
    return {
      leadTime: String(body.leadTime || '1 - 2 ngày hoàn thiện').trim(),
      customizable: String(body.customizable || 'Có nhận làm theo yêu cầu').trim(),
      material: String(body.material || 'Nguyên liệu thủ công an toàn').trim()
    };
  }
  return {
    usageDuration: String(body.usageDuration || 'Ít sử dụng').trim(),
    warrantyNote: String(body.warrantyNote || 'Kiểm tra trực tiếp khi giao nhận').trim()
  };
}

function enrichListings(listings, reviews) {
  const statsByListing = new Map();
  for (const r of reviews) {
    const lid = r.listingId;
    const cur = statsByListing.get(lid) || { count: 0, sum: 0 };
    cur.count += 1;
    cur.sum += Number(r.rating || 5);
    statsByListing.set(lid, cur);
  }
  return listings.map((item) => {
    const stat = statsByListing.get(item.id);
    const reviewCount = stat ? stat.count : 0;
    const avgRating = reviewCount ? Number((stat.sum / reviewCount).toFixed(1)) : 0;
    const { _uuid: _hiddenUuid, ...publicItem } = item;
    return { ...publicItem, reviewCount, avgRating };
  });
}

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'unico-backend',
    message: 'UniCo Marketplace API đang hoạt động.',
    storageMode: isSupabaseEnabled() ? 'supabase-relational' : 'local-json',
    health: '/api/health'
  });
});

app.get('/api/ping', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, service: 'unico-backend', ts: Date.now() });
});

app.get('/api/health', async (_req, res) => {
  const dbHealth = await checkDatabaseHealth();
  const statusCode = dbHealth.ok ? 200 : 503;
  res.status(statusCode).json({
    ok: dbHealth.ok,
    dbOk: dbHealth.ok,
    dbError: dbHealth.error || null,
    permissionDenied: Boolean(dbHealth.permissionDenied),
    dbLatencyMs: dbHealth.latencyMs ?? null,
    counts: dbHealth.counts || null,
    service: 'unico-backend',
    storageMode: dbHealth.mode,
    buckets: {
      listings: LISTING_IMAGES_BUCKET,
      studentCards: STUDENT_CARDS_BUCKET
    },
    unverifiedOrderLimit: UNVERIFIED_ORDER_LIMIT,
    knosPayFeeRate: KNOSPAY_FEE_RATE,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/auth/register', authRateLimiter, async (req, res, next) => {
  try {
    const { name, role = 'Học sinh THPT', school, contact, password } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanSchool = String(school || '').trim();
    const cleanContact = String(contact || '').trim();
    const rawPassword = String(password || '');

    if (!cleanName || !cleanSchool || !cleanContact) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Họ tên, Trường học và Email hoặc SĐT.' });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }

    const db = await loadState();
    const needle = cleanContact.toLowerCase();
    const existing = (db.users || []).find(
      (u) => String(u.contact || '').trim().toLowerCase() === needle
    );
    if (existing) {
      return res.status(409).json({ error: 'Email hoặc SĐT này đã được đăng ký. Vui lòng đăng nhập.' });
    }

    const passwordHash = hashPassword(rawPassword);
    const safeRole = sanitizeUserRole(role, 'Học sinh THPT');
    const isEduEmail = EDU_EMAIL_REGEX.test(cleanContact);
    let createdUser;

    if (isSupabaseEnabled()) {
      createdUser = await registerUserRelational({
        name: cleanName,
        role: safeRole,
        school: cleanSchool,
        contact: cleanContact,
        passwordHash,
        verified: false,
        verifiedMethod: 'none'
      });
      invalidateStateCache();
    } else {
      createdUser = {
        id: makeLocalId('u'),
        name: cleanName,
        role: safeRole,
        school: cleanSchool,
        contact: cleanContact,
        isAdmin: false,
        verified: false,
        verifiedMethod: 'none',
        _passwordHash: passwordHash,
        createdAt: new Date().toISOString()
      };
      db.users.push(createdUser);
      writeLocalFallbackDb(db);
    }

    const publicUser = sanitizeUser(createdUser);
    const token = signSessionToken(publicUser);
    return res.status(201).json({
      token,
      user: publicUser,
      requiresEduOtp: isEduEmail,
      message: isEduEmail
        ? `Đã tạo tài khoản cho ${cleanName}. Vui lòng nhập mã OTP gửi tới ${cleanContact} để mở khóa tích xanh HSSV.`
        : `Đã tạo tài khoản cho ${cleanName}. Bạn có thể xác thực HSSV trong Hồ sơ để mở khóa đăng bán.`
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/login', authRateLimiter, async (req, res, next) => {
  try {
    const { contact, password } = req.body || {};
    const cleanContact = String(contact || '').trim();
    const rawPassword = String(password || '');
    if (!cleanContact || !rawPassword) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Email / SĐT và mật khẩu.' });
    }

    const needle = cleanContact.toLowerCase();
    const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const adminPassword = String(process.env.ADMIN_PASSWORD || '');
    const db = await loadState();

    if (adminEmail && adminPassword && needle === adminEmail && timingSafeStringEqual(rawPassword, adminPassword)) {
      let adminUser = (db.users || []).find(
        (u) => String(u.contact || '').trim().toLowerCase() === adminEmail
      );
      if (!adminUser) {
        const adminName = String(process.env.ADMIN_NAME || 'Quản trị viên UniCo').trim();
        const passwordHash = hashPassword(adminPassword);
        if (isSupabaseEnabled()) {
          adminUser = await registerUserRelational({
            name: adminName,
            role: 'admin',
            school: 'Hệ thống UniCo',
            contact: adminEmail,
            passwordHash,
            isAdmin: true,
            verified: true,
            verifiedMethod: 'edu_email'
          });
          invalidateStateCache();
        } else {
          adminUser = {
            id: 'u-admin-system',
            name: adminName,
            role: 'Quản trị viên UniCo',
            school: 'Hệ thống UniCo',
            contact: adminEmail,
            isAdmin: true,
            verified: true,
            verifiedMethod: 'edu_email',
            _passwordHash: passwordHash,
            createdAt: new Date().toISOString()
          };
          db.users.push(adminUser);
          writeLocalFallbackDb(db);
        }
      }
      const publicAdmin = sanitizeUser({ ...adminUser, isAdmin: true });
      const token = signSessionToken(publicAdmin);
      return res.json({ token, user: publicAdmin, message: `Chào mừng Quản trị viên ${publicAdmin.name}` });
    }

    const found = (db.users || []).find(
      (u) => String(u.contact || '').trim().toLowerCase() === needle
    );
    if (!found || !found._passwordHash || !verifyPassword(rawPassword, found._passwordHash)) {
      return res.status(401).json({ error: 'Email / SĐT hoặc mật khẩu không đúng.' });
    }

    const publicUser = sanitizeUser(found);
    const token = signSessionToken(publicUser);
    return res.json({
      token,
      user: publicUser,
      message: `Chào mừng trở lại, ${publicUser.name}`
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ user: sanitizeUser(req.authUser) });
});

app.patch('/api/auth/me', requireAuth, writeRateLimiter, async (req, res, next) => {
  try {
    const { name, school, role } = req.body || {};
    const cleanName = name !== undefined ? String(name).trim().slice(0, 80) : undefined;
    const cleanSchool = school !== undefined ? String(school).trim().slice(0, 120) : undefined;
    const cleanRole = role !== undefined ? String(role).trim().slice(0, 60) : undefined;

    if (cleanName !== undefined && cleanName.length < 2) {
      return res.status(400).json({ error: 'Họ tên phải có ít nhất 2 ký tự.' });
    }
    if (cleanSchool !== undefined && cleanSchool.length < 2) {
      return res.status(400).json({ error: 'Vui lòng nhập tên trường hợp lệ.' });
    }

    const db = await loadState();
    const idx = (db.users || []).findIndex((u) => isSameUserId(u.id, req.authUser.id));
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    }

    const current = db.users[idx];
    const nextUser = {
      ...current,
      name: cleanName !== undefined ? cleanName : current.name,
      school: cleanSchool !== undefined ? cleanSchool : current.school,
      role: current.isAdmin
        ? current.role
        : (cleanRole !== undefined && cleanRole ? sanitizeUserRole(cleanRole, current.role || 'Học sinh THPT') : current.role)
    };

    if (isSupabaseEnabled()) {
      await updateUserProfileRelational(current.id, {
        name: nextUser.name,
        school: nextUser.school,
        role: nextUser.isAdmin ? undefined : nextUser.role
      });
      invalidateStateCache();
    } else {
      db.users[idx] = nextUser;
      writeLocalFallbackDb(db);
    }

    const publicUser = sanitizeUser(nextUser);
    const token = signSessionToken(publicUser);
    return res.json({ user: publicUser, token, message: 'Đã cập nhật hồ sơ cá nhân.' });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/change-password', requireAuth, authRateLimiter, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    const cur = String(currentPassword || '');
    const nextPwd = String(newPassword || '');
    if (!cur || !nextPwd) {
      return res.status(400).json({ error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.' });
    }
    if (nextPwd.length < 6 || nextPwd.length > 128) {
      return res.status(400).json({ error: 'Mật khẩu mới phải từ 6 đến 128 ký tự.' });
    }
    if (cur === nextPwd) {
      return res.status(400).json({ error: 'Mật khẩu mới cần khác với mật khẩu hiện tại.' });
    }

    const db = await loadState();
    const idx = (db.users || []).findIndex((u) => isSameUserId(u.id, req.authUser.id));
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    }

    const current = db.users[idx];
    if (!current._passwordHash || !verifyPassword(cur, current._passwordHash)) {
      return res.status(401).json({ error: 'Mật khẩu hiện tại không đúng.' });
    }

    const nextHash = hashPassword(nextPwd);
    if (isSupabaseEnabled()) {
      await updateUserPasswordRelational(current.id, nextHash);
      invalidateStateCache();
    } else {
      db.users[idx] = { ...current, _passwordHash: nextHash };
      writeLocalFallbackDb(db);
    }

    const publicUser = sanitizeUser(current);
    const token = signSessionToken(publicUser);
    return res.json({ user: publicUser, token, message: 'Đã đổi mật khẩu thành công.' });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/forgot-password/send', authRateLimiter, async (req, res, next) => {
  try {
    const cleanContact = String(req.body?.contact || '').trim();
    if (!cleanContact) {
      return res.status(400).json({ error: 'Vui lòng nhập Email hoặc SĐT đã đăng ký.' });
    }
    const db = await loadState();
    const needle = cleanContact.toLowerCase();
    const found = (db.users || []).find(
      (u) => String(u.contact || '').trim().toLowerCase() === needle
    );
    if (!found) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản với Email hoặc SĐT này.' });
    }
    if (isAdminUser(found)) {
      return res.status(403).json({ error: 'Tài khoản quản trị viên không hỗ trợ đặt lại mật khẩu qua OTP công khai.' });
    }
    const now = Date.now();
    const existing = passwordResetOtpStore.get(found.id);
    if (existing && now - existing.sentAt < EDU_OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((EDU_OTP_COOLDOWN_MS - (now - existing.sentAt)) / 1000);
      return res.status(429).json({ error: `Vui lòng đợi ${waitSec} giây trước khi gửi lại mã OTP.` });
    }
    const code = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString('hex');
    passwordResetOtpStore.set(found.id, {
      contact: found.contact,
      salt,
      codeHash: hashOtpCode(code, salt),
      sentAt: now,
      expiresAt: now + EDU_OTP_TTL_MS,
      attempts: 0
    });
    const delivery = await deliverPasswordResetOtpEmail({
      toEmail: found.contact,
      code,
      userName: found.name
    });
    return res.json({
      ok: true,
      contact: found.contact,
      expiresInSec: Math.round(EDU_OTP_TTL_MS / 1000),
      demoMode: Boolean(delivery.demoMode),
      ...(delivery.demoMode ? { demoCode: code } : {}),
      message: delivery.demoMode
        ? 'Đã tạo mã OTP đặt lại mật khẩu (chế độ thử nghiệm). Mã có hiệu lực trong 5 phút.'
        : `Đã gửi mã OTP 6 chữ số tới ${found.contact}. Mã có hiệu lực trong 5 phút.`
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/forgot-password/reset', authRateLimiter, async (req, res, next) => {
  try {
    const cleanContact = String(req.body?.contact || '').trim();
    const inputCode = String(req.body?.code || '').trim();
    const nextPwd = String(req.body?.newPassword || '');
    if (!cleanContact || !inputCode || !nextPwd) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Email/SĐT, mã OTP và mật khẩu mới.' });
    }
    if (nextPwd.length < 6 || nextPwd.length > 128) {
      return res.status(400).json({ error: 'Mật khẩu mới phải từ 6 đến 128 ký tự.' });
    }
    const db = await loadState();
    const needle = cleanContact.toLowerCase();
    const idx = (db.users || []).findIndex(
      (u) => String(u.contact || '').trim().toLowerCase() === needle
    );
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản với Email hoặc SĐT này.' });
    }
    const targetUser = db.users[idx];
    const record = passwordResetOtpStore.get(targetUser.id);
    if (!record) {
      return res.status(400).json({ error: 'Chưa có mã OTP đặt lại mật khẩu hoặc mã đã hết hạn. Vui lòng gửi lại mã mới.' });
    }
    if (Date.now() > record.expiresAt) {
      passwordResetOtpStore.delete(targetUser.id);
      return res.status(400).json({ error: 'Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.' });
    }
    record.attempts += 1;
    if (record.attempts > EDU_OTP_MAX_ATTEMPTS) {
      passwordResetOtpStore.delete(targetUser.id);
      return res.status(429).json({ error: 'Bạn đã nhập sai mã OTP quá nhiều lần. Vui lòng yêu cầu mã mới.' });
    }
    if (!verifyOtpCode(inputCode, record)) {
      return res.status(400).json({ error: 'Mã OTP không đúng. Vui lòng kiểm tra lại.' });
    }
    const nextHash = hashPassword(nextPwd);
    if (isSupabaseEnabled()) {
      await updateUserPasswordRelational(targetUser.id, nextHash);
      invalidateStateCache();
    } else {
      db.users[idx] = { ...targetUser, _passwordHash: nextHash };
      writeLocalFallbackDb(db);
    }
    passwordResetOtpStore.delete(targetUser.id);
    return res.json({
      ok: true,
      message: 'Đã đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.'
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const db = await loadState();
    const users = (db.users || []).map((u) => sanitizeUser(u));
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ users, total: users.length });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/admin/users/:id/verify', requireAuth, requireAdmin, writeRateLimiter, async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const { verified = true, verifiedMethod = 'student_card' } = req.body || {};
    const nextVerified = Boolean(verified);
    const nextMethod = nextVerified ? String(verifiedMethod || 'student_card') : 'none';
    const db = await loadState();
    const idx = (db.users || []).findIndex((u) => isSameUserId(u.id, targetId));
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản người dùng.' });
    }
    if (!nextVerified && (isSameUserId(db.users[idx].id, req.authUser.id) || isAdminUser(db.users[idx]))) {
      return res.status(400).json({ error: 'Không thể thu hồi xác thực của tài khoản Quản trị viên.' });
    }
    let updated;
    if (isSupabaseEnabled()) {
      await updateUserVerificationRelational(db.users[idx].id, {
        verified: nextVerified,
        reviewerNote: nextVerified ? `Admin duyệt xác thực HSSV (${nextMethod})` : 'Admin thu hồi xác thực'
      });
      updated = {
        ...db.users[idx],
        verified: nextVerified,
        verificationStatus: nextVerified ? 'verified' : 'unverified',
        verifiedMethod: nextMethod
      };
      invalidateStateCache();
    } else {
      updated = { ...db.users[idx], verified: nextVerified, verifiedMethod: nextMethod };
      db.users[idx] = updated;
      writeLocalFallbackDb(db);
    }
    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

app.post('/api/demo/reset', (req, res, next) => {
  if (process.env.ALLOW_DEMO_RESET !== 'true') {
    return res.status(403).json({ error: 'Chức năng reset dữ liệu mẫu đã bị tắt trong môi trường vận hành.' });
  }
  return next();
}, requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    invalidateStateCache();
    await clearAllUploadedFiles();
    let fresh;
    if (isSupabaseEnabled()) {
      fresh = await resetRelationalDb();
    } else {
      fresh = JSON.parse(JSON.stringify(SEED_DATA));
      writeLocalFallbackDb(fresh);
    }
    invalidateStateCache();
    res.json({
      ok: true,
      message: 'Đã khôi phục toàn bộ dữ liệu mẫu UniCo.',
      counts: {
        listings: fresh.listings.length,
        orders: fresh.orders.length,
        messages: fresh.messages.length,
        reviews: fresh.reviews.length
      }
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/bootstrap', optionalAuth, async (req, res, next) => {
  try {
    const db = await loadState();
    const listings = enrichListings([...db.listings], db.reviews).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const authUser = req.authUser;
    const orders = authUser
      ? filterOrdersForUser(db.orders || [], authUser).map(({ _uuid: _hidden, ...pub }) => pub)
      : [];
    const messages = authUser
      ? filterMessagesForUser(db.messages || [], db.listings || [], authUser)
      : [];
    const reviews = db.reviews || [];
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      listings,
      orders,
      messages,
      reviews,
      counts: {
        listings: listings.length,
        orders: orders.length,
        messages: messages.length,
        reviews: reviews.length
      }
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/listings', async (req, res, next) => {
  try {
    const { type = 'all', q = '', category = '', sort = 'newest', school = 'all' } = req.query;
    const db = await loadState();
    let items = enrichListings([...db.listings], db.reviews);
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');

    if (type && type !== 'all') {
      items = items.filter((item) => item.type === type);
    }
    if (category && category !== 'all') {
      const catNeedle = String(category).toLowerCase();
      items = items.filter((item) => String(item.category || '').toLowerCase() === catNeedle);
    }
    if (school && school !== 'all') {
      const schoolNeedle = String(school).toLowerCase();
      items = items.filter((item) => String(item.school || '').toLowerCase() === schoolNeedle);
    }
    if (q && String(q).trim()) {
      const norm = (s) =>
        String(s || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd');
      const needle = norm(q).trim();
      items = items.filter((item) =>
        norm(item.title).includes(needle) ||
        norm(item.school).includes(needle) ||
        norm(item.category).includes(needle) ||
        norm(item.sellerName).includes(needle) ||
        norm(item.description).includes(needle)
      );
    }

    if (sort === 'price-asc' || sort === 'price_asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc' || sort === 'price_desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'popular') items.sort((a, b) => (b.sold || 0) - (a.sold || 0));
    else items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = items.length;
    if (req.query.page !== undefined || req.query.limit !== undefined) {
      const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 24));
      const totalPages = Math.max(1, Math.ceil(total / parsedLimit));
      const parsedPage = Math.min(totalPages, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
      const start = (parsedPage - 1) * parsedLimit;
      const pagedItems = items.slice(start, start + parsedLimit);
      return res.json({
        items: pagedItems,
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages,
        hasMore: parsedPage < totalPages
      });
    }

    return res.json({
      items,
      total,
      page: 1,
      limit: total,
      totalPages: 1,
      hasMore: false
    });
  } catch (err) {
    next(err);
  }
});

const uploadListingImages = upload.fields([
  { name: 'imageFile', maxCount: 1 },
  { name: 'imageFiles', maxCount: 4 }
]);

function collectUploadedListingFiles(req) {
  const list = [];
  if (req.file) list.push(req.file);
  if (req.files && typeof req.files === 'object') {
    if (Array.isArray(req.files.imageFiles)) list.push(...req.files.imageFiles);
    if (Array.isArray(req.files.imageFile)) list.push(...req.files.imageFile);
  }
  return list.slice(0, 4);
}

app.post('/api/listings', requireAuth, writeRateLimiter, uploadListingImages, async (req, res, next) => {
  try {
    const body = req.body || {};
    const db = await loadState();
    const actorUser = req.authUser;
    const actorId = actorUser.id;
    if (!actorUser.verified) {
      return res.status(403).json({
        error: 'Tài khoản chưa xác thực HSSV chỉ được xem và mua đơn giá trị thấp. Vui lòng xác thực HSSV để đăng bán.'
      });
    }

    const title = String(body.title || '').trim();
    const price = Number(body.price || 0);
    if (!title || !Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'Thiếu tên tin đăng hoặc giá bán hợp lệ.' });
    }

    const type = ['2hand', 'service', 'diy'].includes(body.type) ? body.type : '2hand';
    const rawStock = Number(body.stock);
    const parsedStock = type === '2hand' ? (Number.isFinite(rawStock) && rawStock >= 1 ? Math.floor(rawStock) : 1) : null;
    const ownerFolder = actorUser?.id || actorId || 'anonymous';
    const rawFiles = collectUploadedListingFiles(req);
    const uploadedList = [];
    for (const file of rawFiles) {
      const persisted = await persistListingImage(file, ownerFolder);
      if (persisted?.url) uploadedList.push({ url: persisted.url, path: persisted.path || null });
    }
    const fallbackImg = '/products/prod-01.jpg';
    const requestedImageUrl = String(body.imageUrl || '').trim();
    const safeFallbackUrl = isSafeImageUrl(requestedImageUrl) ? requestedImageUrl : fallbackImg;
    const finalImages = uploadedList.length > 0
      ? uploadedList
      : [{ url: safeFallbackUrl, path: null }];
    const finalImageUrl = finalImages[0].url;
    const sellerUuid = actorUser?.id || actorId || toUuid('user', body.sellerId || 'unico-system-seller');
    const resolvedSellerName = isAdminUser(actorUser)
      ? String(body.sellerName || actorUser?.name || 'Thành viên UniCo').trim()
      : String(actorUser?.name || 'Thành viên UniCo').trim();

    const newListing = {
      id: makeLocalId('lst'),
      title,
      category: String(body.category || (type === 'service' ? 'Dịch vụ HSSV' : type === 'diy' ? 'Hoa Len & DIY' : 'Đồ 2hand')).trim(),
      type,
      price,
      oldPrice: Number(body.oldPrice) > price ? Number(body.oldPrice) : Math.round(price * 1.25),
      school: String(body.school || actorUser?.school || 'Trường HSSV').trim(),
      location: String(body.location || 'Giao tại cổng trường').trim(),
      condition: String(body.condition || (type === 'service' ? 'Nhận lịch linh hoạt' : type === 'diy' ? 'Làm thủ công mới 100%' : 'Mới 95%')).trim(),
      sellerName: resolvedSellerName,
      sellerId: sellerUuid,
      verifiedSeller: true,
      featured: false,
      sold: 0,
      stock: parsedStock,
      image: finalImageUrl,
      images: finalImages,
      description: String(body.description || 'Tin đăng trực tiếp trên chợ học sinh sinh viên UniCo.').trim(),
      details: parseDetailsField(body, type),
      createdAt: new Date().toISOString()
    };

    if (isSupabaseEnabled()) {
      await insertListingRelational(newListing);
      invalidateStateCache();
    } else {
      db.listings.unshift(newListing);
      writeLocalFallbackDb(db);
    }

    return res.status(201).json({ item: { ...newListing, reviewCount: 0, avgRating: 0 } });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/listings/:id', requireAuth, writeRateLimiter, uploadListingImages, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = await loadState();
    const idx = db.listings.findIndex((x) => x.id === id || x._uuid === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng.' });
    }

    const current = { ...db.listings[idx] };
    const actorUser = req.authUser;
    const isAdmin = isAdminUser(actorUser);
    if (!isAdmin && !actorUser.verified) {
      return res.status(403).json({ error: 'Bạn cần đăng nhập tài khoản HSSV đã xác thực để chỉnh sửa tin đăng.' });
    }
    if (!isAdmin && !isSameUserId(current.sellerId, actorUser.id)) {
      return res.status(403).json({ error: 'Bạn chỉ được phép chỉnh sửa tin đăng do chính tài khoản mình tạo.' });
    }

    const body = req.body || {};
    const allowed = ['title', 'price', 'oldPrice', 'category', 'type', 'school', 'location', 'condition', 'description'];
    for (const key of allowed) {
      if (body[key] !== undefined) {
        if (key === 'price') {
          const p = Number(body[key]);
          if (!Number.isFinite(p) || p <= 0) {
            return res.status(400).json({ error: 'Giá bán phải lớn hơn 0đ.' });
          }
          current[key] = p;
          if (body.oldPrice === undefined && current.oldPrice && Number(current.oldPrice) <= p) {
            current.oldPrice = Math.round(p * 1.25);
          }
        } else if (key === 'oldPrice') {
          if (body[key] === '' || body[key] === null) {
            current.oldPrice = null;
          } else {
            const op = Number(body[key]);
            if (Number.isFinite(op) && op > Number(current.price || 0)) {
              current.oldPrice = op;
            } else {
              current.oldPrice = null;
            }
          }
        } else if (key === 'type') {
          if (['2hand', 'service', 'diy'].includes(body[key])) {
            current[key] = body[key];
          }
        } else {
          current[key] = String(body[key]).trim();
        }
      }
    }

    const previousImages = Array.isArray(current.images) && current.images.length > 0
      ? current.images.map((img) => (typeof img === 'string' ? { url: img, path: null } : img)).filter((img) => img?.url)
      : current.image
        ? [{ url: current.image, path: null }]
        : [];
    const uploadedFiles = collectUploadedListingFiles(req);
    let existingImagesParam = null;
    if (body.existingImages !== undefined) {
      try {
        const parsed = typeof body.existingImages === 'string' ? JSON.parse(body.existingImages) : body.existingImages;
        if (Array.isArray(parsed)) {
          existingImagesParam = parsed
            .map((entry) => {
              const rawUrl = typeof entry === 'string' ? entry : entry?.url;
              if (!rawUrl) return null;
              const cleanRaw = String(rawUrl).trim();
              const matched = previousImages.find((p) => p.url === cleanRaw || `./${p.url.replace(/^\/+/, '')}` === cleanRaw || p.url.endsWith(cleanRaw.replace(/^\./, '')));
              if (matched) return matched;
              return isSafeImageUrl(cleanRaw) ? { url: cleanRaw, path: null } : null;
            })
            .filter(Boolean);
        }
      } catch {
        existingImagesParam = null;
      }
    }

    if (uploadedFiles.length > 0 || existingImagesParam !== null) {
      const kept = existingImagesParam !== null ? existingImagesParam : [];
      const newlyUploaded = [];
      for (const file of uploadedFiles) {
        const persisted = await persistListingImage(file, actorUser.id);
        if (persisted?.url) newlyUploaded.push({ url: persisted.url, path: persisted.path || null });
      }
      const mergedImages = [...kept, ...newlyUploaded].slice(0, 4);
      if (mergedImages.length > 0) {
        current.images = mergedImages;
        current.image = mergedImages[0].url;
      }
    }

    if (current.type === '2hand') {
      if (body.stock !== undefined && body.stock !== '') {
        const s = Number(body.stock);
        current.stock = Number.isFinite(s) && s >= 0 ? Math.floor(s) : 1;
      } else if (typeof current.stock !== 'number') {
        current.stock = 1;
      }
    } else {
      current.stock = null;
    }

    if (body.details) {
      let parsedDetails = null;
      if (typeof body.details === 'object') {
        parsedDetails = body.details;
      } else if (typeof body.details === 'string') {
        try {
          parsedDetails = JSON.parse(body.details);
        } catch {
          parsedDetails = null;
        }
      }
      if (parsedDetails && typeof parsedDetails === 'object') {
        current.details = { ...(current.details || {}), ...parsedDetails };
      }
    }

    if (isSupabaseEnabled()) {
      await updateListingRelational(current, current);
      invalidateStateCache();
    } else {
      db.listings[idx] = current;
      writeLocalFallbackDb(db);
    }

    if (uploadedFiles.length > 0 || existingImagesParam !== null) {
      const nextUrlSet = new Set((current.images || []).map((img) => img.url));
      for (const oldImg of previousImages) {
        if (oldImg.url && !nextUrlSet.has(oldImg.url)) {
          await removeListingImage(oldImg.url);
        }
      }
    }

    const { _uuid: _hiddenUuid, ...publicItem } = current;
    return res.json({ item: publicItem });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/listings/:id', requireAuth, writeRateLimiter, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = await loadState();
    const target = db.listings.find((x) => x.id === id || x._uuid === id);
    if (!target) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng để xóa.' });
    }
    const actorUser = req.authUser;
    const isAdmin = isAdminUser(actorUser);
    if (!isAdmin && !actorUser.verified) {
      return res.status(403).json({ error: 'Bạn cần tài khoản HSSV đã xác thực để xóa tin đăng.' });
    }
    if (!isAdmin && !isSameUserId(target.sellerId, actorUser.id)) {
      return res.status(403).json({ error: 'Bạn chỉ được phép xóa tin đăng của chính mình.' });
    }

    if (isSupabaseEnabled()) {
      await deleteListingRelational(target);
    } else {
      db.listings = db.listings.filter((x) => x.id !== target.id);
      writeLocalFallbackDb(db);
    }

    const rawImages = [target.image, ...(Array.isArray(target.images) ? target.images : [])];
    const imagesToRemove = Array.from(
      new Set(
        rawImages
          .map((entry) => (typeof entry === 'string' ? entry : entry?.url || entry?.path || ''))
          .filter(Boolean)
      )
    );
    await Promise.all(imagesToRemove.map((imgUrl) => removeListingImage(imgUrl)));
    return res.json({ deleted: true, id: target.id });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/verify-student', requireAuth, authRateLimiter, upload.single('studentCardFile'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const authUser = req.authUser;
    const name = String(body.name || authUser.name || '').trim() || 'Thành viên HSSV';
    const role = authUser.isAdmin
      ? authUser.role
      : sanitizeUserRole(body.role, sanitizeUserRole(authUser.role, 'Học sinh THPT'));
    const school = String(body.school || '').trim();
    const contact = String(body.contact || '').trim();
    const faceMatched = body.faceMatched === 'true' || body.faceMatched === true;
    const parsedSimilarity = body.faceSimilarity !== undefined && body.faceSimilarity !== ''
      ? Number(body.faceSimilarity)
      : null;
    const faceSimilarity = Number.isFinite(parsedSimilarity) ? Math.max(0, Math.min(100, Math.round(parsedSimilarity))) : null;

    if (!school || !contact) {
      return res.status(400).json({ error: 'Vui lòng nhập tên trường và email .edu hoặc SĐT/liên hệ.' });
    }

    const requestedMethod = String(body.verifiedMethod || '').trim();
    if (requestedMethod === 'edu_email') {
      return res.status(400).json({
        error: 'Xác thực email .edu / .edu.vn yêu cầu mã OTP 6 chữ số. Vui lòng bấm Gửi mã OTP trước.'
      });
    }
    const hasCardAndFace = Boolean(req.file) && faceMatched;
    const wasAlreadyVerified = Boolean(authUser?.verified);
    const verified = wasAlreadyVerified || hasCardAndFace;
    const verifiedMethod = hasCardAndFace
      ? 'card_and_face'
      : (wasAlreadyVerified ? (authUser.verifiedMethod || 'edu_email') : 'pending_review');

    const rawUserId = authUser._uuid || authUser.id;
    const currentState = await loadState();
    const contactNeedle = contact.toLowerCase();
    const contactOwner = (currentState.users || []).find(
      (u) => String(u.contact || '').trim().toLowerCase() === contactNeedle && !isSameUserId(u.id, rawUserId)
    );
    if (contactOwner) {
      return res.status(409).json({ error: 'Email hoặc số điện thoại này đã được sử dụng bởi tài khoản khác.' });
    }
    const ownerUuid = toUuid('user', rawUserId);
    const cardUpload = req.file ? await persistStudentCardImage(req.file, ownerUuid) : { path: null, localUrl: null };

    let user;
    if (isSupabaseEnabled()) {
      user = await recordStudentVerification({
        userId: ownerUuid,
        name,
        role,
        school,
        contact,
        cardPath: cardUpload.path,
        verified,
        verifiedMethod,
        faceSimilarity
      });
    } else {
      const db = await loadState();
      const existingIdx = db.users.findIndex((u) => isSameUserId(u.id, rawUserId));
      const prevUser = existingIdx !== -1 ? db.users[existingIdx] : null;
      user = {
        ...(prevUser || {}),
        id: prevUser?.id || rawUserId,
        name,
        role,
        school,
        contact,
        verifiedMethod,
        faceSimilarity,
        cardImageUrl: cardUpload.localUrl || cardUpload.path || prevUser?.cardImageUrl || null,
        verified,
        createdAt: prevUser?.createdAt || new Date().toISOString()
      };
      if (existingIdx !== -1) db.users[existingIdx] = user;
      else db.users.push(user);
      writeLocalFallbackDb(db);
    }

    return res.json({
      user: sanitizeUser(user),
      message: verified
        ? 'Đã xác thực tài khoản HSSV thành công! Bạn đã mở khóa đăng bán & mua đơn không giới hạn.'
        : 'Hồ sơ thẻ HSSV đã được ghi nhận ở trạng thái chờ duyệt (tạm thời chỉ mua được đơn <= 200.000đ). Bạn có thể dùng email .edu/.edu.vn hoặc đối chiếu khuôn mặt để duyệt ngay.'
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/edu-otp/send', requireAuth, authRateLimiter, async (req, res, next) => {
  try {
    const authUser = req.authUser;
    const rawEmail = String(req.body?.email || authUser.contact || '').trim();
    const cleanEmail = rawEmail.toLowerCase();
    if (!EDU_EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ error: 'Vui lòng nhập email học đường hợp lệ có đuôi .edu hoặc .edu.vn.' });
    }

    const storeKey = `${authUser.id}:${cleanEmail}`;
    const existing = eduOtpStore.get(storeKey);
    const now = Date.now();
    if (existing && EDU_OTP_COOLDOWN_MS > 0 && now - existing.sentAt < EDU_OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((EDU_OTP_COOLDOWN_MS - (now - existing.sentAt)) / 1000);
      return res.status(429).json({
        error: `Vui lòng chờ ${waitSec} giây trước khi gửi lại mã OTP.`,
        retryAfterSeconds: waitSec
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString('hex');
    eduOtpStore.set(storeKey, {
      codeHash: hashOtpCode(code, salt),
      salt,
      email: cleanEmail,
      userId: authUser.id,
      sentAt: now,
      expiresAt: now + EDU_OTP_TTL_MS,
      attempts: 0
    });

    const delivery = await deliverEduOtpEmail({
      toEmail: cleanEmail,
      code,
      userName: authUser.name
    });

    return res.json({
      ok: true,
      email: cleanEmail,
      expiresInSeconds: Math.round(EDU_OTP_TTL_MS / 1000),
      cooldownSeconds: Math.round(EDU_OTP_COOLDOWN_MS / 1000),
      demoMode: delivery.demoMode,
      ...(delivery.demoMode ? { demoOtp: code } : {}),
      message: delivery.demoMode
        ? `Đã tạo mã OTP 6 số cho ${cleanEmail} (Chế độ Demo OTP — hiệu lực 5 phút).`
        : `Đã gửi mã OTP 6 số tới ${cleanEmail}. Vui lòng kiểm tra hộp thư (kể cả mục Spam).`
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/edu-otp/verify', requireAuth, authRateLimiter, async (req, res, next) => {
  try {
    const authUser = req.authUser;
    const cleanEmail = String(req.body?.email || authUser.contact || '').trim().toLowerCase();
    const cleanCode = String(req.body?.code || '').trim();
    if (!EDU_EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ error: 'Email học đường không hợp lệ.' });
    }
    if (!/^\d{6}$/.test(cleanCode)) {
      return res.status(400).json({ error: 'Vui lòng nhập đúng mã OTP gồm 6 chữ số.' });
    }

    const storeKey = `${authUser.id}:${cleanEmail}`;
    const record = eduOtpStore.get(storeKey);
    if (!record) {
      return res.status(400).json({ error: 'Chưa có mã OTP hoặc mã đã được sử dụng. Vui lòng bấm Gửi mã OTP mới.' });
    }
    if (Date.now() > record.expiresAt) {
      eduOtpStore.delete(storeKey);
      return res.status(400).json({ error: 'Mã OTP đã hết hạn (quá 5 phút). Vui lòng gửi lại mã mới.' });
    }
    if (record.attempts >= EDU_OTP_MAX_ATTEMPTS) {
      eduOtpStore.delete(storeKey);
      return res.status(429).json({ error: 'Bạn đã nhập sai quá 5 lần. Vui lòng gửi lại mã OTP mới.' });
    }

    if (!verifyOtpCode(cleanCode, record)) {
      record.attempts += 1;
      const remaining = Math.max(0, EDU_OTP_MAX_ATTEMPTS - record.attempts);
      if (remaining === 0) eduOtpStore.delete(storeKey);
      return res.status(400).json({
        error: remaining > 0
          ? `Mã OTP không chính xác (còn ${remaining} lần thử).`
          : 'Bạn đã nhập sai quá 5 lần. Vui lòng gửi lại mã OTP mới.'
      });
    }

    eduOtpStore.delete(storeKey);
    const name = String(req.body?.name || authUser.name || '').trim() || 'Thành viên HSSV';
    const role = authUser.isAdmin
      ? authUser.role
      : sanitizeUserRole(req.body?.role, sanitizeUserRole(authUser.role, 'Học sinh THPT'));
    const school = String(req.body?.school || authUser.school || '').trim() || 'Trường HSSV';
    const rawUserId = authUser._uuid || authUser.id;
    const ownerUuid = toUuid('user', rawUserId);

    let user;
    if (isSupabaseEnabled()) {
      user = await recordStudentVerification({
        userId: ownerUuid,
        name,
        role,
        school,
        contact: cleanEmail,
        cardPath: null,
        verified: true,
        verifiedMethod: 'edu_email',
        faceSimilarity: null
      });
      invalidateStateCache();
    } else {
      const db = await loadState();
      const duplicateOwner = (db.users || []).find(
        (u) => String(u.contact || '').trim().toLowerCase() === cleanEmail && !isSameUserId(u.id, rawUserId)
      );
      if (duplicateOwner) {
        return res.status(409).json({ error: 'Email học đường này đã được liên kết với một tài khoản khác.' });
      }
      const existingIdx = db.users.findIndex((u) => isSameUserId(u.id, rawUserId));
      const prevUser = existingIdx !== -1 ? db.users[existingIdx] : null;
      user = {
        ...(prevUser || {}),
        id: prevUser?.id || rawUserId,
        name,
        role,
        school,
        contact: cleanEmail,
        verifiedMethod: 'edu_email',
        verified: true,
        createdAt: prevUser?.createdAt || new Date().toISOString()
      };
      if (existingIdx !== -1) db.users[existingIdx] = user;
      else db.users.push(user);
      writeLocalFallbackDb(db);
    }

    const publicUser = sanitizeUser(user);
    const token = signSessionToken(publicUser);
    return res.json({
      ok: true,
      user: publicUser,
      token,
      message: `Xác thực OTP thành công cho ${cleanEmail}! Bạn đã mở khóa tích xanh HSSV.`
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders', requireAuth, async (req, res, next) => {
  try {
    const db = await loadState();
    const scoped = filterOrdersForUser(db.orders || [], req.authUser).map(({ _uuid: _hidden, ...o }) => o);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ orders: scoped });
  } catch (err) {
    next(err);
  }
});

app.post('/api/orders', requireAuth, writeRateLimiter, async (req, res, next) => {
  try {
    const {
      items = [],
      paymentMode = 'knospay_escrow',
      paymentMethod = 'VietQR',
      pickupNote = '',
      orderRequirement = '',
      desiredDeadline = ''
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Giỏ hàng đang trống.' });
    }

    const db = await loadState();
    const actorUser = req.authUser;
    const effectiveBuyerVerified = Boolean(actorUser.verified);
    const effectiveBuyerId = actorUser.id;
    const buyerName = actorUser.name || 'Thành viên UniCo';
    const buyerSchool = actorUser.school || 'Chưa cập nhật trường';

    const aggregatedQty = new Map();
    const offerIdByItem = new Map();
    for (const cartItem of items) {
      const itemId = String(cartItem?.id || '').trim();
      const rawQty = cartItem?.qty === undefined || cartItem?.qty === null || cartItem?.qty === '' ? 1 : Number(cartItem.qty);
      if (!itemId || !Number.isFinite(rawQty) || rawQty < 1) {
        return res.status(400).json({ error: 'Dữ liệu sản phẩm hoặc số lượng trong giỏ hàng không hợp lệ.' });
      }
      const qty = Math.min(99, Math.floor(rawQty));
      aggregatedQty.set(itemId, (aggregatedQty.get(itemId) || 0) + qty);
      const offerMsgId = String(cartItem?.offerMessageId || '').trim();
      if (offerMsgId) offerIdByItem.set(itemId, offerMsgId);
    }

    const verifiedItems = [];
    for (const [itemId, qty] of aggregatedQty.entries()) {
      const found = db.listings.find((l) => l.id === itemId || l._uuid === itemId);
      if (!found) {
        return res.status(404).json({ error: `Tin đăng (${itemId}) không còn tồn tại trên hệ thống.` });
      }
      if (found.sellerId && isSameUserId(found.sellerId, effectiveBuyerId)) {
        return res.status(400).json({ error: 'Bạn không thể tự đặt mua tin đăng của chính mình.' });
      }
      if (found.type === '2hand') {
        const avail = typeof found.stock === 'number' ? found.stock : 1;
        if (avail <= 0) {
          return res.status(400).json({ error: `Món 2hand "${found.title}" đã có người đặt mua.` });
        }
        if (qty > avail) {
          return res.status(400).json({ error: `Món 2hand "${found.title}" chỉ còn ${avail} sản phẩm.` });
        }
      }

      let effectivePrice = Number(found.price);
      let negotiatedOfferId = null;
      const requestedOfferId = offerIdByItem.get(itemId);
      if (requestedOfferId) {
        const offerMsg = (db.messages || []).find((m) => m.id === requestedOfferId);
        const sameListing = Boolean(
          offerMsg && (offerMsg.listingId === found.id || (found._uuid && offerMsg.listingId === found._uuid))
        );
        const fromSeller = Boolean(
          offerMsg &&
          offerMsg.senderRole === 'seller' &&
          (!offerMsg.senderId || !found.sellerId || isSameUserId(offerMsg.senderId, found.sellerId))
        );
        const forThisBuyer = Boolean(
          offerMsg && (!offerMsg.buyerId || isSameUserId(offerMsg.buyerId, effectiveBuyerId))
        );
        let parsedOfferPrice = null;
        if (offerMsg && typeof offerMsg.text === 'string') {
          const prefix = offerMsg.text.startsWith('__UNICO_OFFER_ACCEPTED__|')
            ? '__UNICO_OFFER_ACCEPTED__|'
            : offerMsg.text.startsWith('__UNICO_OFFER__|')
              ? '__UNICO_OFFER__|'
              : null;
          if (prefix) {
            try {
              const parsed = JSON.parse(offerMsg.text.slice(prefix.length));
              const p = Math.round(Number(parsed?.price));
              if (Number.isFinite(p) && p >= 1000 && p <= 100000000) {
                parsedOfferPrice = p;
              }
            } catch {
              parsedOfferPrice = null;
            }
          }
        }
        if (!sameListing || !fromSeller || !forThisBuyer || !parsedOfferPrice) {
          return res.status(400).json({
            error: 'Thẻ chốt giá không hợp lệ hoặc chưa được người bán xác nhận cho cuộc trò chuyện này.'
          });
        }
        effectivePrice = parsedOfferPrice;
        negotiatedOfferId = offerMsg.id;
      }

      verifiedItems.push({
        id: found.id,
        _uuid: found._uuid,
        title: found.title,
        type: found.type,
        price: effectivePrice,
        ...(negotiatedOfferId ? { originalPrice: Number(found.price), negotiatedOfferId } : {}),
        school: found.school,
        sellerId: found.sellerId || toUuid('user', 'unico-system-seller'),
        sellerName: found.sellerName,
        image: found.image,
        qty
      });
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    if (!effectiveBuyerVerified && subtotal > UNVERIFIED_ORDER_LIMIT) {
      return res.status(403).json({
        error: `Tài khoản chưa xác thực HSSV chỉ được mua đơn giá trị thấp tối đa ${UNVERIFIED_ORDER_LIMIT.toLocaleString('vi-VN')}đ. Vui lòng xác thực HSSV để đặt đơn ${subtotal.toLocaleString('vi-VN')}đ.`
      });
    }

    const safePaymentMode = paymentMode === 'direct' ? 'direct' : 'knospay_escrow';
    const allowedPaymentMethods = ['VietQR', 'MoMo', 'ZaloPay', 'Campus COD'];
    const normalizedMethod = allowedPaymentMethods.includes(paymentMethod) ? paymentMethod : 'VietQR';
    const effectiveMethod =
      safePaymentMode === 'knospay_escrow' && normalizedMethod === 'Campus COD' ? 'VietQR' : normalizedMethod;

    const knosPayFee =
      safePaymentMode === 'knospay_escrow'
        ? Math.max(2000, Math.round((subtotal * KNOSPAY_FEE_RATE) / 1000) * 1000)
        : 0;
    const totalAmount = subtotal + knosPayFee;
    const orderCode = `UC${Math.floor(100000 + Math.random() * 900000)}`;

    const sellerIds = Array.from(new Set(verifiedItems.map((i) => i.sellerId).filter(Boolean)));
    const paymentPayload =
      effectiveMethod === 'VietQR'
        ? buildVietQrPayload({ amount: totalAmount, orderCode, safePaymentMode, provider: 'VietQR' })
        : effectiveMethod === 'MoMo'
          ? {
              ...buildVietQrPayload({ amount: totalAmount, orderCode, safePaymentMode, provider: 'MoMo' }),
              deeplinkHint: `momo://app?amount=${totalAmount}&note=${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'}-${orderCode}`
            }
          : effectiveMethod === 'ZaloPay'
            ? {
                ...buildVietQrPayload({ amount: totalAmount, orderCode, safePaymentMode, provider: 'ZaloPay' }),
                deeplinkHint: `zalopay://app?amount=${totalAmount}&note=${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'}-${orderCode}`
              }
            : {
                provider: 'Campus COD',
                pickupNote: pickupNote || 'Giao trực tiếp tại cổng trường / KTX (0đ ship)',
                transferContent: orderCode
              };

    const initialStatus =
      safePaymentMode === 'direct' && effectiveMethod === 'Campus COD' ? 'confirmed_pickup' : 'awaiting_payment';
    const createdNowMs = Date.now();
    const paymentExpiresAt =
      initialStatus === 'awaiting_payment' ? new Date(createdNowMs + PAYMENT_TIMEOUT_MS).toISOString() : null;
    if (paymentExpiresAt && paymentPayload && typeof paymentPayload === 'object') {
      paymentPayload.expiresAt = paymentExpiresAt;
    }

    const publicItems = verifiedItems.map(({ _uuid: _hidden, ...rest }) => rest);
    const order = {
      id: `ord-${createdNowMs}`,
      orderCode,
      items: publicItems,
      sellerIds,
      subtotal,
      knosPayFee,
      totalAmount,
      paymentMode: safePaymentMode,
      escrowStatus: safePaymentMode === 'knospay_escrow' ? 'awaiting_deposit' : 'none',
      paymentMethod: effectiveMethod,
      paymentPayload,
      paymentExpiresAt,
      buyerId: effectiveBuyerId,
      buyerName,
      buyerSchool,
      buyerVerified: effectiveBuyerVerified,
      pickupNote: String(pickupNote || '').trim(),
      orderRequirement: String(orderRequirement || '').trim(),
      desiredDeadline: String(desiredDeadline || '').trim(),
      status: initialStatus,
      soldCounted: false,
      stockRestored: false,
      reviewed: false,
      reviewedItemIds: [],
      statusHistory: [
        {
          status: initialStatus,
          actorRole: 'buyer',
          at: new Date().toISOString(),
          note: safePaymentMode === 'knospay_escrow' ? 'Tạo đơn bảo vệ KnosPay' : `Tạo đơn thanh toán trực tiếp (${effectiveMethod})`
        }
      ],
      createdAt: new Date().toISOString()
    };

    if (isSupabaseEnabled()) {
      await createOrdersRelational(order, verifiedItems);
    } else {
      for (const bought of verifiedItems) {
        const found = db.listings.find((l) => l.id === bought.id);
        if (found && found.type === '2hand') {
          const avail = typeof found.stock === 'number' ? found.stock : 1;
          found.stock = Math.max(0, avail - bought.qty);
        }
      }
      db.orders.unshift(order);
      writeLocalFallbackDb(db);
    }

    return res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

app.post('/api/orders/:id/confirm-payment', requireAuth, writeRateLimiter, async (req, res, next) => {
  try {
    const db = await loadState();
    const idx = db.orders.findIndex((o) => o.id === req.params.id || o._uuid === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });

    const ord = { ...db.orders[idx] };
    const actorId = req.authUser.id;
    if (!ord.buyerId || !isSameUserId(actorId, ord.buyerId)) {
      return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận thanh toán.' });
    }
    if (ord.status === 'cancelled' && ord.autoCancelledAt) {
      return res.status(400).json({ error: 'Đơn hàng đã tự động hủy do quá hạn 30 phút chưa chuyển khoản.' });
    }
    if (ord.status !== 'awaiting_payment' && !(ord.paymentMode === 'direct' && ord.status === 'confirmed_pickup')) {
      return res.status(400).json({ error: 'Đơn hàng không ở trạng thái chờ thanh toán.' });
    }

    const now = new Date().toISOString();
    if (ord.paymentMode === 'knospay_escrow') {
      ord.status = 'escrow_holding';
      ord.escrowStatus = 'holding';
    } else {
      ord.status = 'paid';
    }
    ord.paidAt = now;
    ord.updatedAt = now;
    ord.statusHistory = Array.isArray(ord.statusHistory) ? [...ord.statusHistory] : [];
    ord.statusHistory.push({
      status: ord.status,
      actorRole: 'buyer',
      at: now,
      note: ord.paymentMode === 'knospay_escrow' ? 'KnosPay đã nhận và giữ tiền trung gian' : 'Đã xác nhận thanh toán trực tiếp'
    });

    if (isSupabaseEnabled()) {
      await updateOrderRelational(ord);
      invalidateStateCache();
    } else {
      db.orders[idx] = ord;
      writeLocalFallbackDb(db);
    }

    const { _uuid: _hidden, ...publicOrder } = ord;
    return res.json({ order: publicOrder });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/orders/:id/status', requireAuth, writeRateLimiter, async (req, res, next) => {
  try {
    const { status, disputeReason = '', actorRole = 'buyer', resolutionNote = '' } = req.body || {};
    const allowed = ['awaiting_payment', 'confirmed_pickup', 'escrow_holding', 'paid', 'delivered', 'completed', 'disputed', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái đơn hàng không hợp lệ.' });
    }

    if (actorRole === 'arbiter' && !isAdminUser(req.authUser)) {
      return res.status(403).json({ error: 'Chỉ Quản trị viên / Trọng tài KnosPay mới có quyền phân xử tranh chấp.' });
    }

    const db = await loadState();
    const idx = db.orders.findIndex((o) => o.id === req.params.id || o._uuid === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });

    const ord = { ...db.orders[idx] };
    const actorId = req.authUser.id;
    const isOrderSeller = Boolean(actorId && Array.isArray(ord.sellerIds) && ord.sellerIds.some((sid) => isSameUserId(sid, actorId)));
    const isOrderBuyer = Boolean(ord.buyerId && isSameUserId(actorId, ord.buyerId));

    if (ord.status === 'completed' || ord.status === 'cancelled') {
      return res.status(400).json({ error: 'Đơn hàng đã ở trạng thái kết thúc, không thể thay đổi thêm.' });
    }

    const allowedTransitions = ord.paymentMode === 'knospay_escrow'
      ? {
          awaiting_payment: ['escrow_holding', 'cancelled'],
          escrow_holding: ['delivered', 'completed', 'disputed', 'cancelled'],
          delivered: ['completed', 'disputed', 'cancelled'],
          disputed: ['completed', 'cancelled']
        }
      : {
          awaiting_payment: ['paid', 'cancelled'],
          confirmed_pickup: ['paid', 'delivered', 'completed', 'cancelled'],
          paid: ['delivered', 'completed', 'cancelled'],
          delivered: ['completed', 'cancelled']
        };

    const nextAllowed = allowedTransitions[ord.status] || [];
    if (!nextAllowed.includes(status)) {
      return res.status(400).json({
        error: `Không thể chuyển trạng thái đơn từ "${ord.status}" sang "${status}".`
      });
    }

    if (status === 'escrow_holding' || status === 'paid') {
      if (actorRole !== 'buyer' || !isOrderBuyer) {
        return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận đã thanh toán.' });
      }
    }

    if (status === 'delivered') {
      if (actorRole !== 'seller' || !isOrderSeller) {
        return res.status(403).json({ error: 'Chỉ người bán của đơn hàng này mới có quyền báo đã bàn giao.' });
      }
    }

    if (status === 'completed') {
      if (ord.paymentMode === 'knospay_escrow') {
        if (actorRole === 'seller') {
          return res.status(403).json({
            error: 'Người bán không thể tự giải ngân KnosPay. Chỉ người mua xác nhận đã nhận hàng/file hoặc Trọng tài KnosPay xử lý tranh chấp mới được giải ngân.'
          });
        }
        if (ord.status === 'disputed' && actorRole !== 'arbiter') {
          return res.status(403).json({ error: 'Đơn đang trong quá trình khiếu nại — cần Trọng tài KnosPay phân xử.' });
        }
        if (actorRole === 'buyer' && !isOrderBuyer) {
          return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận & giải ngân KnosPay.' });
        }
        if (actorRole !== 'buyer' && actorRole !== 'arbiter') {
          return res.status(403).json({ error: 'Vai trò không có quyền giải ngân KnosPay.' });
        }
      } else if (actorRole === 'buyer') {
        if (!isOrderBuyer) {
          return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận hoàn tất.' });
        }
      } else if (actorRole === 'seller') {
        if (!isOrderSeller) {
          return res.status(403).json({ error: 'Chỉ người bán của đơn hàng này mới có quyền xác nhận hoàn tất.' });
        }
      } else if (actorRole !== 'arbiter') {
        return res.status(403).json({ error: 'Vai trò không có quyền xác nhận hoàn tất đơn hàng.' });
      }
    }

    if (status === 'disputed') {
      if (ord.paymentMode !== 'knospay_escrow') {
        return res.status(400).json({ error: 'Chỉ đơn dùng KnosPay mới hỗ trợ đóng băng tiền trung gian.' });
      }
      if (actorRole !== 'buyer' || !isOrderBuyer) {
        return res.status(403).json({ error: 'Chỉ người mua mới có thể mở yêu cầu KnosPay giữ tiền đối chiếu.' });
      }
      if (!String(disputeReason || '').trim()) {
        return res.status(400).json({ error: 'Vui lòng nhập lý do khiếu nại để KnosPay đối chiếu.' });
      }
    }

    if (status === 'cancelled') {
      if (ord.status === 'disputed') {
        if (actorRole !== 'arbiter') {
          return res.status(403).json({ error: 'Đơn đang khiếu nại cần Trọng tài KnosPay quyết định hoàn tiền.' });
        }
      } else if (actorRole === 'buyer') {
        if (!isOrderBuyer) {
          return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có thể hủy đơn.' });
        }
        if (ord.paymentMode === 'knospay_escrow' && ord.status !== 'awaiting_payment') {
          return res.status(400).json({ error: 'Đơn KnosPay đã nộp tiền không thể tự hủy — vui lòng mở yêu cầu KnosPay đối chiếu.' });
        }
      } else if (actorRole === 'seller') {
        if (!isOrderSeller) {
          return res.status(403).json({ error: 'Chỉ người bán của đơn hàng này mới có quyền hủy đơn.' });
        }
      } else if (actorRole !== 'arbiter') {
        return res.status(403).json({ error: 'Không có quyền hủy đơn hàng này.' });
      }
    }

    const prevStatus = ord.status;
    const now = new Date().toISOString();
    ord.status = status;
    ord.updatedAt = now;
    ord.statusHistory = Array.isArray(ord.statusHistory) ? [...ord.statusHistory] : [];

    if (ord.paymentMode === 'knospay_escrow') {
      if (status === 'escrow_holding') {
        ord.escrowStatus = 'holding';
        if (!ord.paidAt) ord.paidAt = now;
      } else if (status === 'delivered') {
        ord.escrowStatus = 'delivered';
      } else if (status === 'completed') {
        ord.escrowStatus = 'released';
        ord.releasedAt = now;
        if (prevStatus === 'disputed' && actorRole === 'arbiter') {
          ord.disputeResolution = 'release_seller';
          ord.resolutionNote = String(resolutionNote || 'Trọng tài KnosPay xác nhận người bán bàn giao đạt yêu cầu và giải ngân.').trim();
        }
      } else if (status === 'disputed') {
        ord.escrowStatus = 'disputed';
        ord.disputeReason = String(disputeReason).trim();
        ord.disputedAt = now;
      } else if (status === 'cancelled') {
        ord.escrowStatus = ord.paidAt ? 'refunded' : 'none';
        if (prevStatus === 'disputed' && actorRole === 'arbiter') {
          ord.disputeResolution = 'refund_buyer';
          ord.resolutionNote = String(resolutionNote || 'Trọng tài KnosPay chấp thuận khiếu nại và hoàn tiền về cho người mua.').trim();
        }
      }
    } else if (status === 'paid' && !ord.paidAt) {
      ord.paidAt = now;
    }

    if (status === 'completed' && !ord.soldCounted) {
      for (const bought of ord.items || []) {
        const found = db.listings.find((l) => l.id === bought.id || l._uuid === bought.id);
        if (found) {
          const nextSold = (found.sold || 0) + (Number(bought.qty) || 1);
          found.sold = nextSold;
          if (isSupabaseEnabled()) {
            await updateListingRelational(found, { sold: nextSold });
          }
        }
      }
      ord.soldCounted = true;
    }

    if (status === 'cancelled' && !ord.stockRestored) {
      for (const bought of ord.items || []) {
        const found = db.listings.find((l) => l.id === bought.id || l._uuid === bought.id);
        if (found && found.type === '2hand') {
          const nextStock = (typeof found.stock === 'number' ? found.stock : 0) + (Number(bought.qty) || 1);
          found.stock = nextStock;
          if (isSupabaseEnabled()) {
            await updateListingRelational(found, { stock: nextStock });
          }
        }
      }
      ord.stockRestored = true;
    }

    ord.statusHistory.push({
      status,
      actorRole,
      at: now,
      note: status === 'disputed'
        ? String(disputeReason).trim()
        : (ord.resolutionNote && prevStatus === 'disputed' ? ord.resolutionNote : '')
    });

    if (isSupabaseEnabled()) {
      await updateOrderRelational(ord);
      invalidateStateCache();
    } else {
      db.orders[idx] = ord;
      writeLocalFallbackDb(db);
    }

    const { _uuid: _hidden, ...publicOrder } = ord;
    return res.json({ order: publicOrder });
  } catch (err) {
    next(err);
  }
});

app.get('/api/messages', requireAuth, async (req, res, next) => {
  try {
    const { listingId = '' } = req.query;
    const db = await loadState();
    const scoped = filterMessagesForUser(db.messages || [], db.listings || [], req.authUser);
    const list = listingId
      ? scoped.filter((m) => m.listingId === listingId)
      : scoped;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ messages: list });
  } catch (err) {
    next(err);
  }
});

app.post('/api/messages', requireAuth, writeRateLimiter, async (req, res, next) => {
  try {
    const authUser = req.authUser;
    const { listingId, listingTitle = '', text = '', buyerId: requestedBuyerId = '' } = req.body || {};
    if (!listingId || !String(text).trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập nội dung tin nhắn.' });
    }
    const db = await loadState();
    const listing = db.listings.find((l) => l.id === listingId || l._uuid === listingId);
    const isListingSeller = Boolean(listing?.sellerId && isSameUserId(listing.sellerId, authUser.id));
    const cleanRole = isListingSeller ? 'seller' : 'buyer';
    const cleanSender = authUser.school
      ? `${authUser.name} (${authUser.school})`
      : (authUser.name || 'Thành viên UniCo');
    const cleanText = String(text).trim();
    if (cleanText.length > 2000) {
      return res.status(400).json({ error: 'Nội dung tin nhắn quá dài (tối đa 2.000 ký tự).' });
    }
    const sellerId = listing?.sellerId || (isListingSeller ? authUser.id : 'unico-system-seller');
    const cleanTargetBuyer = String(requestedBuyerId || '').trim();
    const latestBuyerMsg = [...db.messages]
      .reverse()
      .find((m) => m.listingId === (listing?.id || listingId) && m.buyerId && !isSameUserId(m.buyerId, sellerId));
    const buyerId = isListingSeller
      ? ((cleanTargetBuyer && !isSameUserId(cleanTargetBuyer, sellerId)) ? cleanTargetBuyer : (latestBuyerMsg?.buyerId || authUser.id))
      : authUser.id;

    let msg;
    if (isSupabaseEnabled()) {
      const saved = await insertMessageRelational({
        listingId: listing?.id || listingId,
        listingUuid: listing?._uuid || null,
        senderId: authUser.id,
        buyerId,
        sellerId,
        senderRole: cleanRole,
        senderName: cleanSender,
        text: cleanText
      });
      msg = {
        id: saved.id,
        listingId: listing?.id || listingId,
        listingTitle: listingTitle || listing?.title || 'Tin đăng UniCo',
        senderId: authUser.id,
        buyerId,
        sellerId,
        senderRole: cleanRole,
        senderName: cleanSender,
        text: cleanText,
        createdAt: saved.createdAt
      };
      if (cachedState && Array.isArray(cachedState.messages)) {
        cachedState.messages.push(msg);
        cachedStateAt = Date.now();
        res.locals.cacheUpdatedInPlace = true;
      }
    } else {
      msg = {
        id: makeLocalId('msg'),
        listingId: listing?.id || listingId,
        listingTitle: listingTitle || listing?.title || 'Tin đăng UniCo',
        senderId: authUser.id,
        buyerId,
        sellerId,
        senderRole: cleanRole,
        senderName: cleanSender,
        text: cleanText,
        createdAt: new Date().toISOString()
      };
      db.messages.push(msg);
      writeLocalFallbackDb(db);
    }

    return res.status(201).json({ message: msg });
  } catch (err) {
    next(err);
  }
});

app.get('/api/reviews', async (req, res, next) => {
  try {
    const { listingId = '' } = req.query;
    const db = await loadState();
    const list = listingId
      ? db.reviews.filter((r) => r.listingId === listingId)
      : db.reviews;
    res.json({ reviews: list });
  } catch (err) {
    next(err);
  }
});

app.post('/api/reviews', requireAuth, writeRateLimiter, async (req, res, next) => {
  try {
    const authUser = req.authUser;
    const { listingId, orderId = '', rating = 5, comment = '' } = req.body || {};
    if (!listingId || !String(comment).trim()) {
      return res.status(400).json({ error: 'Vui lòng chọn số sao và nhập nhận xét.' });
    }
    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const db = await loadState();
    const listing = db.listings.find((l) => l.id === listingId || l._uuid === listingId);
    if (!listing && !orderId) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng để đánh giá.' });
    }
    if (listing && listing.sellerId && isSameUserId(listing.sellerId, authUser.id)) {
      return res.status(403).json({ error: 'Bạn không thể tự đánh giá tin đăng của chính mình.' });
    }

    const resolvedListingId = listing?.id || listingId;
    let orderIdx = orderId ? db.orders.findIndex((o) => o.id === orderId || o._uuid === orderId) : -1;
    if (!orderId) {
      orderIdx = (db.orders || []).findIndex((o) => {
        if (!o || o.status !== 'completed') return false;
        if (!o.buyerId || !isSameUserId(authUser.id, o.buyerId)) return false;
        const itemIds = (o.items || []).map((i) => i.id);
        if (!itemIds.includes(resolvedListingId)) return false;
        const reviewedIds = Array.isArray(o.reviewedItemIds) ? o.reviewedItemIds : [];
        return !reviewedIds.includes(resolvedListingId);
      });
    }
    const order = orderIdx !== -1 ? { ...db.orders[orderIdx] } : null;

    if (orderId && !order) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng để đánh giá.' });
    }
    if (!order) {
      return res.status(403).json({ error: 'Chỉ người mua đã hoàn tất đơn hàng mới có thể đánh giá sản phẩm/dịch vụ này.' });
    }
    if (!order.buyerId || !isSameUserId(authUser.id, order.buyerId)) {
      return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có thể đánh giá.' });
    }
    if (order.status !== 'completed') {
      return res.status(400).json({ error: 'Chỉ có thể đánh giá sau khi đơn hàng đã hoàn tất.' });
    }
    const orderItemIds = (order.items || []).map((i) => i.id);
    if (!orderItemIds.includes(resolvedListingId)) {
      return res.status(400).json({ error: 'Sản phẩm/dịch vụ không thuộc đơn hàng này.' });
    }
    const reviewedIds = Array.isArray(order.reviewedItemIds) ? order.reviewedItemIds : [];
    if (reviewedIds.includes(resolvedListingId)) {
      return res.status(400).json({ error: 'Bạn đã đánh giá sản phẩm/dịch vụ này trong đơn hàng.' });
    }
    order.reviewedItemIds = [...reviewedIds, resolvedListingId];
    order.reviewed = orderItemIds.length > 0 && orderItemIds.every((id) => order.reviewedItemIds.includes(id));

    const cleanName = String(authUser.name || 'Thành viên UniCo').trim();
    const cleanSchool = String(authUser.school || 'Thành viên UniCo').trim();
    const cleanComment = String(comment).trim();

    let review;
    if (isSupabaseEnabled()) {
      const targetListingUuid = listing?._uuid || toUuid('listing', listingId);
      const saved = await insertReviewRelational({
        listingUuid: targetListingUuid,
        orderUuid: order?._uuid || null,
        reviewerId: authUser.id,
        sellerId: listing?.sellerId || order?.sellerIds?.[0] || 'unico-system-seller',
        reviewerName: cleanName,
        reviewerSchool: cleanSchool,
        rating: safeRating,
        comment: cleanComment
      });
      if (order) {
        await updateOrderRelational(order);
      }
      review = {
        id: saved.id,
        listingId: listing?.id || listingId,
        orderId: order?.id || orderId,
        reviewerId: authUser.id,
        reviewerName: cleanName,
        reviewerSchool: cleanSchool,
        rating: safeRating,
        comment: cleanComment,
        usedKnosPay: order?.paymentMode === 'knospay_escrow',
        createdAt: saved.createdAt
      };
    } else {
      if (order && orderIdx !== -1) {
        db.orders[orderIdx] = order;
      }
      review = {
        id: makeLocalId('rev'),
        listingId: listing?.id || listingId,
        orderId,
        reviewerId: authUser.id,
        reviewerName: cleanName,
        reviewerSchool: cleanSchool,
        rating: safeRating,
        comment: cleanComment,
        usedKnosPay: order?.paymentMode === 'knospay_escrow',
        createdAt: new Date().toISOString()
      };
      db.reviews.unshift(review);
      writeLocalFallbackDb(db);
    }

    return res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Ảnh tải lên vượt quá giới hạn 5MB.' });
  }
  if (err && err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ error: 'Tệp tải lên vượt quá số lượng hoặc sai tên trường cho phép.' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Dữ liệu JSON gửi lên không hợp lệ.' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Dung lượng yêu cầu vượt quá giới hạn cho phép.' });
  }
  const statusCode = Number(err?.statusCode || err?.status) || 500;
  return res.status(statusCode).json({ error: err?.message || 'Lỗi máy chủ nội bộ.' });
});

app.listen(PORT, () => {
  console.log(`UniCo backend running at http://localhost:${PORT} (${isSupabaseEnabled() ? 'Supabase 7-table mode' : 'Local JSON mode'})`);
  setInterval(() => {
    loadState().catch(() => {});
  }, 60 * 1000).unref?.();
  const keepAliveBase = String(process.env.RENDER_EXTERNAL_URL || process.env.KEEP_ALIVE_URL || '').trim().replace(/\/+$/, '');
  if (keepAliveBase) {
    const pingUrl = `${keepAliveBase}/api/ping`;
    setInterval(() => {
      fetch(pingUrl, { headers: { 'user-agent': 'unico-keep-alive' } }).catch(() => {});
    }, 10 * 60 * 1000).unref?.();
    console.log(`Keep-alive enabled: pinging ${pingUrl} every 10m`);
  }
});
