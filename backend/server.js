import express from 'express';
import cors from 'cors';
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
  resetRelationalDb,
  toUuid,
  updateListingRelational,
  updateOrderRelational
} from './db.js';
import {
  UPLOAD_DIR,
  clearAllUploadedFiles,
  persistListingImage,
  persistStudentCardImage,
  removeListingImage,
  upload
} from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB_FILE = path.join(__dirname, 'unico-data.json');

const app = express();
const PORT = process.env.PORT || 4000;

const STATE_CACHE_TTL_MS = 20000;
let cachedState = null;
let cachedStateAt = 0;
let inflightStatePromise = null;

function invalidateStateCache() {
  cachedState = null;
  cachedStateAt = 0;
}

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
    res.on('finish', () => {
      if (res.statusCode < 400) invalidateStateCache();
    });
  }
  next();
});
app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/products', express.static(path.join(__dirname, '..', 'public', 'products')));

function readLocalFallbackDb() {
  if (!fs.existsSync(LOCAL_DB_FILE)) {
    fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(SEED_DATA, null, 2), 'utf8');
  }
  const parsed = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, 'utf8'));
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [...DEMO_USERS],
    listings: Array.isArray(parsed.listings) ? parsed.listings : [],
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : []
  };
}

function writeLocalFallbackDb(data) {
  invalidateStateCache();
  fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

async function loadState({ fresh = false } = {}) {
  if (!isSupabaseEnabled()) {
    return readLocalFallbackDb();
  }
  const now = Date.now();
  if (!fresh && cachedState && now - cachedStateAt < STATE_CACHE_TTL_MS) {
    return cachedState;
  }
  if (inflightStatePromise) {
    return inflightStatePromise;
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
  return inflightStatePromise;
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

function getActorFromReq(req, db) {
  const rawActorId = String(req.headers['x-user-id'] || req.body?.actorId || req.body?.sellerId || '').trim();
  const user = resolveUserById(db.users, rawActorId);
  const actorId = user?.id || (rawActorId ? toUuid('user', rawActorId) : '');
  return { actorId, rawActorId, user };
}

function buildVietQrUrl({ amount, orderCode, bankId = 'MB', accountNo = '0987654321', accountName = 'UNICO MARKETPLACE' }) {
  const info = encodeURIComponent(`UNICO ${orderCode}`);
  const accName = encodeURIComponent(accountName);
  const amt = Math.max(1000, Math.round(Number(amount) || 0));
  return `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.png?amount=${amt}&addInfo=${info}&accountName=${accName}`;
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
    demoUsers: DEMO_USERS,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/demo/reset', async (_req, res, next) => {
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
      message: 'Đã khôi phục toàn bộ dữ liệu mẫu UniCo sạch sẽ cho buổi demo.',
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

app.get('/api/bootstrap', async (_req, res, next) => {
  try {
    const db = await loadState();
    const listings = enrichListings([...db.listings], db.reviews).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const orders = (db.orders || []).map(({ _uuid: _hidden, ...pub }) => pub);
    const messages = db.messages || [];
    const reviews = db.reviews || [];
    res.setHeader('Cache-Control', 'private, max-age=10');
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
      const needle = String(q).trim().toLowerCase();
      items = items.filter((item) =>
        String(item.title || '').toLowerCase().includes(needle) ||
        String(item.school || '').toLowerCase().includes(needle) ||
        String(item.category || '').toLowerCase().includes(needle) ||
        String(item.sellerName || '').toLowerCase().includes(needle) ||
        String(item.description || '').toLowerCase().includes(needle)
      );
    }

    if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'popular') items.sort((a, b) => (b.sold || 0) - (a.sold || 0));
    else items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
});

app.post('/api/listings', upload.single('imageFile'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const db = await loadState();
    const { actorId, rawActorId, user: actorUser } = getActorFromReq(req, db);
    if (!rawActorId || rawActorId === 'guest') {
      return res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản HSSV đã xác thực để đăng bán.' });
    }
    const isVerified = actorUser ? Boolean(actorUser.verified) : (body.verifiedSeller === 'true' || body.verifiedSeller === true);
    if (!isVerified) {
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
    const uploaded = req.file ? await persistListingImage(req.file, ownerFolder) : { url: '', path: null };
    const fallbackImg = '/products/prod-01.jpg';
    const finalImageUrl = uploaded.url || String(body.imageUrl || '').trim() || fallbackImg;
    const sellerUuid = actorUser?.id || actorId || toUuid('user', body.sellerId || 'unico-system-seller');

    const newListing = {
      id: `lst-${Date.now()}`,
      title,
      category: String(body.category || (type === 'service' ? 'Dịch vụ HSSV' : type === 'diy' ? 'Hoa Len & DIY' : 'Đồ 2hand')).trim(),
      type,
      price,
      oldPrice: Number(body.oldPrice) > price ? Number(body.oldPrice) : Math.round(price * 1.25),
      school: String(body.school || actorUser?.school || 'Trường HSSV').trim(),
      location: String(body.location || 'Giao tại cổng trường').trim(),
      condition: String(body.condition || (type === 'service' ? 'Nhận lịch linh hoạt' : type === 'diy' ? 'Làm thủ công mới 100%' : 'Mới 95%')).trim(),
      sellerName: String(body.sellerName || actorUser?.name || 'Thành viên UniCo').trim(),
      sellerId: sellerUuid,
      verifiedSeller: true,
      featured: false,
      sold: 0,
      stock: parsedStock,
      image: finalImageUrl,
      images: [{ url: finalImageUrl, path: uploaded.path }],
      description: String(body.description || 'Tin đăng trực tiếp trên chợ học sinh sinh viên UniCo.').trim(),
      details: parseDetailsField(body, type),
      createdAt: new Date().toISOString()
    };

    if (isSupabaseEnabled()) {
      await insertListingRelational(newListing);
    } else {
      db.listings.unshift(newListing);
      writeLocalFallbackDb(db);
    }

    return res.status(201).json({ item: { ...newListing, reviewCount: 0, avgRating: 0 } });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/listings/:id', upload.single('imageFile'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = await loadState();
    const idx = db.listings.findIndex((x) => x.id === id || x._uuid === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng.' });
    }

    const current = { ...db.listings[idx] };
    const { actorId, user: actorUser } = getActorFromReq(req, db);
    if (!actorId || !actorUser?.verified) {
      return res.status(403).json({ error: 'Bạn cần đăng nhập tài khoản HSSV đã xác thực để chỉnh sửa tin đăng.' });
    }
    if (!isSameUserId(current.sellerId, actorUser.id)) {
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

    const previousImage = current.image;
    if (req.file) {
      const uploaded = await persistListingImage(req.file, actorUser.id);
      current.image = uploaded.url;
      current.images = [{ url: uploaded.url, path: uploaded.path }];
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
    } else {
      db.listings[idx] = current;
      writeLocalFallbackDb(db);
    }

    if (req.file && previousImage && previousImage !== current.image) {
      await removeListingImage(previousImage);
    }

    const { _uuid: _hiddenUuid, ...publicItem } = current;
    return res.json({ item: publicItem });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/listings/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = await loadState();
    const target = db.listings.find((x) => x.id === id || x._uuid === id);
    if (!target) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng để xóa.' });
    }
    const { actorId, user: actorUser } = getActorFromReq(req, db);
    if (!actorId || !actorUser?.verified) {
      return res.status(403).json({ error: 'Bạn cần tài khoản HSSV đã xác thực để xóa tin đăng.' });
    }
    if (!isSameUserId(target.sellerId, actorUser.id)) {
      return res.status(403).json({ error: 'Bạn chỉ được phép xóa tin đăng của chính mình.' });
    }

    if (isSupabaseEnabled()) {
      await deleteListingRelational(target);
    } else {
      db.listings = db.listings.filter((x) => x.id !== target.id);
      writeLocalFallbackDb(db);
    }

    await removeListingImage(target.image);
    return res.json({ deleted: true, id: target.id });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/verify-student', upload.single('studentCardFile'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim() || 'Thành viên HSSV';
    const role = String(body.role || 'Học sinh THPT').trim();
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

    const isEduEmail = /\.edu(\.[a-z]{2})?$/i.test(contact) || contact.toLowerCase().endsWith('.edu.vn');
    const hasCardAndFace = Boolean(req.file) && faceMatched;
    const verified = isEduEmail || hasCardAndFace;
    const verifiedMethod = isEduEmail ? 'edu_email' : (hasCardAndFace ? 'card_and_face' : 'pending_review');

    const existingUserId = String(req.headers['x-user-id'] || body.userId || '').trim();
    const rawUserId = existingUserId && existingUserId !== 'guest' ? existingUserId : `u-${Date.now()}`;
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
      user,
      message: verified
        ? 'Đã xác thực tài khoản HSSV thành công! Bạn đã mở khóa đăng bán & mua đơn không giới hạn.'
        : 'Tài khoản chưa đủ điều kiện xác thực ngay (chỉ mua được đơn <= 200.000đ). Hãy dùng email .edu/.edu.vn hoặc tải ảnh thẻ HSSV.'
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders', async (_req, res, next) => {
  try {
    const db = await loadState();
    const orders = db.orders.map(({ _uuid: _hidden, ...o }) => o);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

app.post('/api/orders', async (req, res, next) => {
  try {
    const {
      items = [],
      paymentMode = 'knospay_escrow',
      paymentMethod = 'VietQR',
      pickupNote = '',
      orderRequirement = '',
      desiredDeadline = '',
      buyerId = 'guest',
      buyerName = 'Khách vãng lai',
      buyerSchool = 'Chưa xác thực trường',
      buyerVerified = false
    } = req.body || {};

    if (!buyerId || buyerId === 'guest') {
      return res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản để đặt mua sản phẩm.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Giỏ hàng đang trống.' });
    }

    const db = await loadState();
    const actorUser = resolveUserById(db.users, buyerId);
    const effectiveBuyerVerified = actorUser ? Boolean(actorUser.verified) : Boolean(buyerVerified);
    const effectiveBuyerId = actorUser?.id || (buyerId && buyerId !== 'guest' ? toUuid('user', buyerId) : 'guest');

    const aggregatedQty = new Map();
    for (const cartItem of items) {
      const itemId = String(cartItem?.id || '').trim();
      const qty = Math.max(1, Math.floor(Number(cartItem?.qty || 1)));
      if (!itemId) {
        return res.status(400).json({ error: 'Dữ liệu sản phẩm trong giỏ hàng không hợp lệ.' });
      }
      aggregatedQty.set(itemId, (aggregatedQty.get(itemId) || 0) + qty);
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
      verifiedItems.push({
        id: found.id,
        _uuid: found._uuid,
        title: found.title,
        type: found.type,
        price: Number(found.price),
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
    const effectiveMethod =
      safePaymentMode === 'knospay_escrow' && paymentMethod === 'Campus COD' ? 'VietQR' : paymentMethod;

    const knosPayFee =
      safePaymentMode === 'knospay_escrow'
        ? Math.max(2000, Math.round((subtotal * KNOSPAY_FEE_RATE) / 1000) * 1000)
        : 0;
    const totalAmount = subtotal + knosPayFee;
    const orderCode = `UC${Math.floor(100000 + Math.random() * 900000)}`;

    const sellerIds = Array.from(new Set(verifiedItems.map((i) => i.sellerId).filter(Boolean)));
    const qrAccountName = safePaymentMode === 'knospay_escrow' ? 'KNOSPAY ESCROW UNICO' : 'NGUOI BAN UNICO';
    const paymentPayload =
      effectiveMethod === 'VietQR'
        ? {
            provider: 'VietQR',
            qrUrl: buildVietQrUrl({ amount: totalAmount, orderCode, accountName: qrAccountName }),
            transferContent: `${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
          }
        : effectiveMethod === 'MoMo'
          ? {
              provider: 'MoMo',
              deeplinkHint: `momo://app?amount=${totalAmount}&note=${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'}-${orderCode}`,
              transferContent: `${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
            }
          : effectiveMethod === 'ZaloPay'
            ? {
                provider: 'ZaloPay',
                deeplinkHint: `zalopay://app?amount=${totalAmount}&note=${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'}-${orderCode}`,
                transferContent: `${safePaymentMode === 'knospay_escrow' ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
              }
            : {
                provider: 'Campus COD',
                pickupNote: pickupNote || 'Giao trực tiếp tại cổng trường / KTX (0đ ship)',
                transferContent: orderCode
              };

    const initialStatus =
      safePaymentMode === 'direct' && effectiveMethod === 'Campus COD' ? 'confirmed_pickup' : 'awaiting_payment';

    const publicItems = verifiedItems.map(({ _uuid: _hidden, ...rest }) => rest);
    const order = {
      id: `ord-${Date.now()}`,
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

app.post('/api/orders/:id/confirm-payment', async (req, res, next) => {
  try {
    const db = await loadState();
    const idx = db.orders.findIndex((o) => o.id === req.params.id || o._uuid === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });

    const ord = { ...db.orders[idx] };
    const { actorId } = getActorFromReq(req, db);
    if (!actorId || actorId === 'guest') {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để xác nhận thanh toán.' });
    }
    if (ord.buyerId && ord.buyerId !== 'guest' && !isSameUserId(actorId, ord.buyerId)) {
      return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận thanh toán.' });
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

app.patch('/api/orders/:id/status', async (req, res, next) => {
  try {
    const { status, disputeReason = '', actorRole = 'buyer', resolutionNote = '' } = req.body || {};
    const allowed = ['awaiting_payment', 'confirmed_pickup', 'escrow_holding', 'paid', 'delivered', 'completed', 'disputed', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Trạng thái đơn hàng không hợp lệ.' });
    }

    const db = await loadState();
    const idx = db.orders.findIndex((o) => o.id === req.params.id || o._uuid === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });

    const ord = { ...db.orders[idx] };
    const { actorId } = getActorFromReq(req, db);
    if (!actorId || actorId === 'guest') {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để thao tác trên đơn hàng.' });
    }
    const isOrderSeller = Boolean(actorId && Array.isArray(ord.sellerIds) && ord.sellerIds.some((sid) => isSameUserId(sid, actorId)));
    const isOrderBuyer = !ord.buyerId || ord.buyerId === 'guest' ? true : isSameUserId(actorId, ord.buyerId);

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
      if (actorRole !== 'seller' || (ord.sellerIds?.length && !isOrderSeller)) {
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
      } else if (actorRole === 'buyer' && !isOrderBuyer) {
        return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có quyền xác nhận hoàn tất.' });
      } else if (actorRole === 'seller' && ord.sellerIds?.length && !isOrderSeller) {
        return res.status(403).json({ error: 'Chỉ người bán của đơn hàng này mới có quyền xác nhận hoàn tất.' });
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
        if (ord.sellerIds?.length && !isOrderSeller) {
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

app.get('/api/messages', async (req, res, next) => {
  try {
    const { listingId = '' } = req.query;
    const db = await loadState();
    const list = listingId
      ? db.messages.filter((m) => m.listingId === listingId)
      : db.messages;
    res.json({ messages: list });
  } catch (err) {
    next(err);
  }
});

app.post('/api/messages', async (req, res, next) => {
  try {
    const rawActorId = String(req.headers['x-user-id'] || req.body?.actorId || '').trim();
    if (!rawActorId || rawActorId === 'guest') {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để nhắn tin.' });
    }
    const { listingId, listingTitle = '', senderRole = 'buyer', senderName = 'Thành viên UniCo', text = '' } = req.body || {};
    if (!listingId || !String(text).trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập nội dung tin nhắn.' });
    }
    const db = await loadState();
    const listing = db.listings.find((l) => l.id === listingId || l._uuid === listingId);
    const cleanRole = senderRole === 'seller' ? 'seller' : 'buyer';
    const cleanSender = String(senderName || 'Thành viên UniCo').trim();
    const cleanText = String(text).trim();

    let msg;
    if (isSupabaseEnabled()) {
      const saved = await insertMessageRelational({
        listingId: listing?.id || listingId,
        listingUuid: listing?._uuid || null,
        senderRole: cleanRole,
        senderName: cleanSender,
        text: cleanText
      });
      msg = {
        id: saved.id,
        listingId: listing?.id || listingId,
        listingTitle: listingTitle || listing?.title || 'Tin đăng UniCo',
        senderRole: cleanRole,
        senderName: cleanSender,
        text: cleanText,
        createdAt: saved.createdAt
      };
    } else {
      msg = {
        id: `msg-${Date.now()}`,
        listingId,
        listingTitle: listingTitle || listing?.title || 'Tin đăng UniCo',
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

app.post('/api/reviews', async (req, res, next) => {
  try {
    const rawActorId = String(req.headers['x-user-id'] || req.body?.actorId || '').trim();
    if (!rawActorId || rawActorId === 'guest') {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để gửi đánh giá.' });
    }
    const { listingId, orderId = '', reviewerName = 'Học sinh / Sinh viên', reviewerSchool = '', rating = 5, comment = '' } = req.body || {};
    if (!listingId || !String(comment).trim()) {
      return res.status(400).json({ error: 'Vui lòng chọn số sao và nhập nhận xét.' });
    }
    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const db = await loadState();
    const listing = db.listings.find((l) => l.id === listingId || l._uuid === listingId);
    const orderIdx = orderId ? db.orders.findIndex((o) => o.id === orderId || o._uuid === orderId) : -1;
    const order = orderIdx !== -1 ? { ...db.orders[orderIdx] } : null;

    if (orderId && !order) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng để đánh giá.' });
    }
    if (order) {
      const { actorId } = getActorFromReq(req, db);
      if (order.buyerId && order.buyerId !== 'guest' && actorId && !isSameUserId(actorId, order.buyerId)) {
        return res.status(403).json({ error: 'Chỉ người mua của đơn hàng này mới có thể đánh giá.' });
      }
      if (order.status !== 'completed') {
        return res.status(400).json({ error: 'Chỉ có thể đánh giá sau khi đơn hàng đã hoàn tất.' });
      }
      const orderItemIds = (order.items || []).map((i) => i.id);
      if (!orderItemIds.includes(listingId)) {
        return res.status(400).json({ error: 'Sản phẩm/dịch vụ không thuộc đơn hàng này.' });
      }
      const reviewedIds = Array.isArray(order.reviewedItemIds) ? order.reviewedItemIds : [];
      if (reviewedIds.includes(listingId)) {
        return res.status(400).json({ error: 'Bạn đã đánh giá sản phẩm/dịch vụ này trong đơn hàng.' });
      }
      order.reviewedItemIds = [...reviewedIds, listingId];
      order.reviewed = orderItemIds.length > 0 && orderItemIds.every((id) => order.reviewedItemIds.includes(id));
    } else if (!listing) {
      return res.status(404).json({ error: 'Không tìm thấy tin đăng để đánh giá.' });
    }

    const cleanName = String(reviewerName).trim();
    const cleanSchool = String(reviewerSchool || 'Thành viên UniCo').trim();
    const cleanComment = String(comment).trim();

    let review;
    if (isSupabaseEnabled()) {
      const targetListingUuid = listing?._uuid || toUuid('listing', listingId);
      const saved = await insertReviewRelational({
        listingUuid: targetListingUuid,
        orderUuid: order?._uuid || null,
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
        id: `rev-${Date.now()}`,
        listingId,
        orderId,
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
  const statusCode = Number(err?.statusCode || err?.status) || 500;
  return res.status(statusCode).json({ error: err?.message || 'Lỗi máy chủ nội bộ.' });
});

app.listen(PORT, () => {
  console.log(`UniCo backend running at http://localhost:${PORT} (${isSupabaseEnabled() ? 'Supabase 7-table mode' : 'Local JSON mode'})`);
  const keepAliveBase = String(process.env.RENDER_EXTERNAL_URL || process.env.KEEP_ALIVE_URL || '').trim().replace(/\/+$/, '');
  if (keepAliveBase) {
    const pingUrl = `${keepAliveBase}/api/ping`;
    setInterval(() => {
      fetch(pingUrl, { headers: { 'user-agent': 'unico-keep-alive' } }).catch(() => {});
    }, 10 * 60 * 1000).unref?.();
    console.log(`Keep-alive enabled: pinging ${pingUrl} every 10m`);
  }
});
