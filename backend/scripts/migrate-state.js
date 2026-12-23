import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const LOCAL_JSON_PATH = path.resolve(__dirname, '..', 'unico-data.json');

// Tự động nạp tệp .env ở thư mục gốc nếu tồn tại (không cần cài thêm gói dotenv)
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));
loadEnvFile(path.join(ROOT_DIR, '.env.local'));

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = String(
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || ''
).trim();
const SUPABASE_STATE_TABLE = String(process.env.SUPABASE_STATE_TABLE || 'unico_state').trim() || 'unico_state';
const SUPABASE_STATE_ID = String(process.env.SUPABASE_STATE_ID || 'main').trim() || 'main';

const isDryRun = process.argv.includes('--dry-run');

if (!isDryRun && (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY)) {
  console.error('Thiếu biến môi trường SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.');
  console.error('Hãy điền vào tệp .env ở thư mục gốc (xem mẫu .env.example) rồi chạy lại:');
  console.error('  node backend/scripts/migrate-state.js');
  process.exit(1);
}

const supabase = SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    })
  : null;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toUuid(namespace, rawId) {
  const str = String(rawId ?? crypto.randomUUID());
  if (UUID_REGEX.test(str)) return str.toLowerCase();
  const hash = crypto.createHash('sha256').update(`unico:${namespace}:${str}`).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function normalizeCategory(typeVal) {
  const val = String(typeVal || '2hand').toLowerCase();
  if (val === 'diy') return 'diy';
  if (val === 'service') return 'service';
  return '2hand';
}

function normalizePayment(method) {
  const val = String(method || 'vietqr').toLowerCase();
  if (val.includes('momo')) return 'momo';
  if (val.includes('zalo')) return 'zalopay';
  return 'vietqr';
}

function normalizeEscrowStatus(status, isEscrow) {
  if (!isEscrow) return 'none';
  const map = {
    none: 'none',
    awaiting_deposit: 'holding',
    holding: 'holding',
    holding_delivered: 'delivered',
    delivered: 'delivered',
    released: 'released',
    frozen: 'disputed',
    disputed: 'disputed',
    refunded: 'refunded',
    cancelled: 'none'
  };
  return map[String(status || '').toLowerCase()] || 'holding';
}

function normalizeOrderStatus(status) {
  const map = {
    awaiting_payment: 'pending',
    confirmed_pickup: 'pending',
    pending: 'pending',
    escrow_holding: 'paid',
    delivered: 'paid',
    paid: 'paid',
    completed: 'completed',
    disputed: 'disputed',
    cancelled: 'cancelled'
  };
  return map[String(status || '').toLowerCase()] || 'paid';
}

function mapUserRole(role) {
  const val = String(role || '').toLowerCase();
  if (val === 'admin') return 'admin';
  if (val === 'buyer') return 'buyer';
  return 'seller';
}

function sanitizeEmail(rawContact, fallbackId, usedEmails) {
  const base = String(rawContact || '').trim().toLowerCase();
  let candidate = base.includes('@')
    ? base
    : `${String(fallbackId).replace(/[^a-zA-Z0-9._-]/g, '_').toLowerCase()}@unico.local`;

  if (usedEmails.has(candidate)) {
    const [localPart, domain] = candidate.split('@');
    const suffix = String(fallbackId).replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(-8) || 'dup';
    candidate = `${localPart}+${suffix}@${domain || 'unico.local'}`;
  }
  usedEmails.add(candidate);
  return candidate;
}

async function loadSourceState() {
  if (supabase && !process.argv.includes('--from-local')) {
    const { data, error } = await supabase
      .from(SUPABASE_STATE_TABLE)
      .select('payload')
      .eq('id', SUPABASE_STATE_ID)
      .maybeSingle();

    if (error) {
      throw new Error(`Không đọc được bảng ${SUPABASE_STATE_TABLE}: ${error.message}`);
    }
    if (data?.payload) {
      console.log(`Nguồn dữ liệu: Supabase (${SUPABASE_STATE_TABLE}, id="${SUPABASE_STATE_ID}")`);
      return data.payload;
    }
  }

  if (!fs.existsSync(LOCAL_JSON_PATH)) {
    throw new Error(`Không tìm thấy nguồn dữ liệu trên Supabase hoặc tại ${LOCAL_JSON_PATH}`);
  }
  console.log(`Nguồn dữ liệu: Tệp cục bộ (${LOCAL_JSON_PATH})`);
  return JSON.parse(fs.readFileSync(LOCAL_JSON_PATH, 'utf8'));
}

async function migrate() {
  const state = await loadSourceState();

  const rawUsers = Array.isArray(state.users) ? state.users : [];
  const rawListings = Array.isArray(state.listings) ? state.listings : [];
  const rawOrders = Array.isArray(state.orders) ? state.orders : [];
  const rawMessages = Array.isArray(state.messages) ? state.messages : [];
  const rawReviews = Array.isArray(state.reviews) ? state.reviews : [];

  // 1. Chuẩn hóa Users & Student Verifications
  const usedEmails = new Set();
  const usersMap = new Map();
  const verificationsPayload = [];

  const systemSellerId = toUuid('user', 'unico-system-seller');
  const guestBuyerId = toUuid('user', 'unico-guest-buyer');

  usersMap.set(systemSellerId, {
    id: systemSellerId,
    email: sanitizeEmail('seller.system@unico.edu.vn', 'system-seller', usedEmails),
    password_hash: 'migrated_placeholder_hash',
    full_name: 'Cộng đồng Sinh viên UniCo',
    school_name: 'ĐHQG Hà Nội',
    role: 'seller',
    verification_status: 'verified',
    edu_email: 'seller.system@unico.edu.vn',
    created_at: '2026-12-01T00:00:00.000Z'
  });

  usersMap.set(guestBuyerId, {
    id: guestBuyerId,
    email: sanitizeEmail('guest.buyer@unico.local', 'guest-buyer', usedEmails),
    password_hash: 'migrated_placeholder_hash',
    full_name: 'Khách vãng lai UniCo',
    school_name: 'Chưa xác thực trường',
    role: 'buyer',
    verification_status: 'unverified',
    edu_email: null,
    created_at: '2026-12-01T00:00:00.000Z'
  });

  for (const u of rawUsers) {
    const id = toUuid('user', u.id);
    const contact = String(u.contact || u.email || '').trim();
    const isEdu = /^[^\s@]+@[^\s@]+\.edu(\.[a-z]{2})?$/i.test(String(contact || '').trim());
    const verified = Boolean(u.verified || u.verification_status === 'verified');

    usersMap.set(id, {
      id,
      email: sanitizeEmail(contact, u.id, usedEmails),
      password_hash: u.passwordHash || u.password_hash || 'migrated_placeholder_hash',
      full_name: String(u.name || u.fullName || 'Thành viên UniCo').trim(),
      school_name: u.school || u.schoolName || null,
      role: mapUserRole(u.role),
      avatar_url: u.avatarUrl || u.avatar_url || null,
      verification_status: verified ? 'verified' : 'unverified',
      edu_email: isEdu ? contact.toLowerCase() : null,
      created_at: u.createdAt || new Date().toISOString()
    });

    if (u.cardImageUrl) {
      verificationsPayload.push({
        id: toUuid('verification', u.id),
        user_id: id,
        school_name: u.school || 'Chưa cập nhật trường',
        edu_email: isEdu ? contact.toLowerCase() : null,
        card_image_path: String(u.cardImageUrl),
        status: verified ? 'approved' : 'pending',
        reviewer_note: `Migrated from legacy method: ${u.verifiedMethod || 'unknown'}`,
        created_at: u.createdAt || new Date().toISOString()
      });
    }
  }

  // 2. Chuẩn hóa Listings
  const listingMetaMap = new Map();
  const listingsPayload = rawListings.map((l) => {
    const id = toUuid('listing', l.id);
    const rawSellerId = l.sellerId || l.seller_id;
    let sellerId = rawSellerId ? toUuid('user', rawSellerId) : systemSellerId;

    if (!usersMap.has(sellerId)) {
      usersMap.set(sellerId, {
        id: sellerId,
        email: sanitizeEmail('', rawSellerId, usedEmails),
        password_hash: 'migrated_placeholder_hash',
        full_name: String(l.sellerName || 'Người bán UniCo').trim(),
        school_name: l.school || 'Hà Nội',
        role: 'seller',
        verification_status: l.verifiedSeller === false ? 'unverified' : 'verified',
        edu_email: null,
        created_at: l.createdAt || new Date().toISOString()
      });
    }

    const category = normalizeCategory(l.type || l.category);
    const rawStock = l.stock === null || l.stock === undefined ? (category === '2hand' ? 1 : 99) : Number(l.stock);
    const stock = Math.max(0, Number.isFinite(rawStock) ? Math.floor(rawStock) : 1);
    const rawImages = Array.isArray(l.images) ? l.images : (l.image ? [l.image] : []);
    const images = rawImages
      .filter(Boolean)
      .map((img) => (typeof img === 'string' ? { url: img, path: null } : { url: img.url || '', path: img.path || null }));

    listingMetaMap.set(id, { sellerId, price: Math.max(0, Math.round(Number(l.price) || 0)), legacyId: l.id });

    return {
      id,
      seller_id: sellerId,
      title: String(l.title || 'Tin đăng UniCo').trim(),
      description: String(l.description || '').trim(),
      category,
      price: Math.max(0, Math.round(Number(l.price) || 0)),
      stock,
      school_name: String(l.school || l.schoolName || 'Hà Nội').trim(),
      status: category === '2hand' && stock === 0 ? 'sold' : 'active',
      images,
      attributes: {
        legacy_id: l.id,
        display_category: l.category || null,
        old_price: l.oldPrice ?? null,
        location: l.location || null,
        condition: l.condition || null,
        seller_name: l.sellerName || null,
        featured: Boolean(l.featured),
        sold: Number(l.sold || 0),
        unlimited_stock: l.stock === null,
        details: l.details || {}
      },
      created_at: l.createdAt || new Date().toISOString()
    };
  });

  // 3. Chuẩn hóa Orders (hỗ trợ cả đơn nhiều món trong items[])
  const ordersMap = new Map();
  for (const o of rawOrders) {
    const items = Array.isArray(o.items) && o.items.length > 0
      ? o.items
      : [{ id: o.listingId || o.listing_id, qty: o.quantity || 1, price: o.unitPrice ?? o.price ?? 0 }];

    const rawBuyerId = o.buyerId && o.buyerId !== 'guest' ? o.buyerId : null;
    let buyerId = rawBuyerId ? toUuid('user', rawBuyerId) : guestBuyerId;
    if (!usersMap.has(buyerId)) {
      usersMap.set(buyerId, {
        id: buyerId,
        email: sanitizeEmail('', rawBuyerId, usedEmails),
        password_hash: 'migrated_placeholder_hash',
        full_name: String(o.buyerName || 'Người mua UniCo').trim(),
        school_name: o.buyerSchool || null,
        role: 'buyer',
        verification_status: o.buyerVerified ? 'verified' : 'unverified',
        edu_email: null,
        created_at: o.createdAt || new Date().toISOString()
      });
    }

    const isEscrow = o.paymentMode === 'knospay_escrow' || Boolean(o.isEscrow);
    items.forEach((item, index) => {
      const listingId = toUuid('listing', item.id);
      const meta = listingMetaMap.get(listingId);
      if (!meta) return;

      const orderKey = items.length === 1 ? o.id : `${o.id}:item:${index}`;
      const orderUuid = toUuid('order', orderKey);
      const qty = Math.max(1, Math.floor(Number(item.qty || 1)));
      const unitPrice = Math.max(0, Math.round(Number(item.price ?? meta.price) || 0));
      const totalAmount = items.length === 1 && Number(o.totalAmount) > 0
        ? Math.round(Number(o.totalAmount))
        : unitPrice * qty;

      ordersMap.set(orderUuid, {
        id: orderUuid,
        listing_id: listingId,
        buyer_id: buyerId,
        seller_id: meta.sellerId,
        quantity: qty,
        unit_price: unitPrice,
        total_amount: totalAmount,
        payment_method: normalizePayment(o.paymentMethod),
        is_escrow: isEscrow,
        escrow_status: normalizeEscrowStatus(o.escrowStatus, isEscrow),
        order_status: normalizeOrderStatus(o.status),
        dispute_reason: o.disputeReason || null,
        created_at: o.createdAt || new Date().toISOString(),
        updated_at: o.updatedAt || o.createdAt || new Date().toISOString()
      });
    });
  }

  // 4. Chuẩn hóa Conversations & Messages
  const convMap = new Map();
  const messagesPayload = [];
  const defaultThptId = usersMap.has(toUuid('user', 'u-demo-thpt')) ? toUuid('user', 'u-demo-thpt') : guestBuyerId;
  const defaultUniId = usersMap.has(toUuid('user', 'u-demo-uni')) ? toUuid('user', 'u-demo-uni') : systemSellerId;

  for (const m of rawMessages) {
    const listingId = m.listingId ? toUuid('listing', m.listingId) : null;
    const meta = listingId ? listingMetaMap.get(listingId) : null;
    const safeListingId = meta ? listingId : null;
    const sellerId = meta ? meta.sellerId : defaultUniId;
    const buyerId = sellerId === defaultThptId ? defaultUniId : defaultThptId;
    const senderId = m.senderRole === 'seller' ? sellerId : buyerId;

    const convKey = `${safeListingId || 'general'}:${buyerId}:${sellerId}`;
    const convId = toUuid('conversation', convKey);
    const createdAt = m.createdAt || new Date().toISOString();

    if (!convMap.has(convKey)) {
      convMap.set(convKey, {
        id: convId,
        listing_id: safeListingId,
        buyer_id: buyerId,
        seller_id: sellerId,
        last_message_at: createdAt
      });
    } else if (createdAt > convMap.get(convKey).last_message_at) {
      convMap.get(convKey).last_message_at = createdAt;
    }

    messagesPayload.push({
      id: toUuid('message', m.id),
      conversation_id: convId,
      sender_id: senderId,
      content: String(m.text || m.content || '').trim() || '(Tin nhắn trống)',
      is_read: true,
      created_at: createdAt
    });
  }

  // 5. Chuẩn hóa Reviews (tự tạo đơn hoàn tất tương ứng nếu là seed review như seed-ord-1)
  const reviewsPayload = [];
  const usedReviewOrderIds = new Set();

  for (const r of rawReviews) {
    const listingId = toUuid('listing', r.listingId);
    const meta = listingMetaMap.get(listingId);
    if (!meta) continue;

    const reviewerKey = `reviewer:${r.reviewerName || r.id}`;
    const reviewerId = toUuid('user', reviewerKey);
    if (!usersMap.has(reviewerId)) {
      usersMap.set(reviewerId, {
        id: reviewerId,
        email: sanitizeEmail('', reviewerKey, usedEmails),
        password_hash: 'migrated_placeholder_hash',
        full_name: String(r.reviewerName || 'Học sinh / Sinh viên').trim(),
        school_name: r.reviewerSchool || 'Hà Nội',
        role: 'buyer',
        verification_status: 'verified',
        edu_email: null,
        created_at: r.createdAt || new Date().toISOString()
      });
    }

    let orderUuid = toUuid('order', r.orderId || `review-order-${r.id}`);
    if (usedReviewOrderIds.has(orderUuid)) {
      orderUuid = toUuid('order', `${r.orderId || 'review'}:${r.id}`);
    }
    usedReviewOrderIds.add(orderUuid);

    if (!ordersMap.has(orderUuid)) {
      const usedKnosPay = Boolean(r.usedKnosPay);
      ordersMap.set(orderUuid, {
        id: orderUuid,
        listing_id: listingId,
        buyer_id: reviewerId,
        seller_id: meta.sellerId,
        quantity: 1,
        unit_price: meta.price,
        total_amount: meta.price,
        payment_method: 'vietqr',
        is_escrow: usedKnosPay,
        escrow_status: usedKnosPay ? 'released' : 'none',
        order_status: 'completed',
        dispute_reason: null,
        created_at: r.createdAt || new Date().toISOString(),
        updated_at: r.createdAt || new Date().toISOString()
      });
    }

    reviewsPayload.push({
      id: toUuid('review', r.id),
      order_id: orderUuid,
      listing_id: listingId,
      reviewer_id: reviewerId,
      seller_id: meta.sellerId,
      rating: Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))),
      comment: String(r.comment || '').trim(),
      created_at: r.createdAt || new Date().toISOString()
    });
  }

  const usersPayload = Array.from(usersMap.values());
  const ordersPayload = Array.from(ordersMap.values());
  const conversationsPayload = Array.from(convMap.values());

  console.log('--- Tóm tắt dữ liệu chuẩn bị migrate ---');
  console.log({
    users: usersPayload.length,
    student_verifications: verificationsPayload.length,
    listings: listingsPayload.length,
    orders: ordersPayload.length,
    conversations: conversationsPayload.length,
    messages: messagesPayload.length,
    reviews: reviewsPayload.length
  });

  if (isDryRun) {
    console.log('[DRY RUN] Đã kiểm tra xong dữ liệu, không ghi lên Supabase.');
    return;
  }

  // Ghi theo đúng thứ tự khóa ngoại
  const steps = [
    ['users', usersPayload],
    ['student_verifications', verificationsPayload],
    ['listings', listingsPayload],
    ['orders', ordersPayload],
    ['conversations', conversationsPayload],
    ['messages', messagesPayload],
    ['reviews', reviewsPayload]
  ];

  for (const [table, rows] of steps) {
    if (!rows.length) {
      console.log(`- Bỏ qua ${table} (0 bản ghi)`);
      continue;
    }
    const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id' });
    if (error) {
      throw new Error(`Lỗi upsert bảng ${table}: ${error.message}`);
    }
    console.log(`+ Đã đồng bộ ${rows.length} bản ghi vào public.${table}`);
  }

  console.log('Hoàn tất migrate toàn bộ dữ liệu sang 7 bảng chuẩn hóa trên Supabase!');
}

migrate().catch((err) => {
  console.error('Migration thất bại:', err.message || err);
  process.exit(1);
});
