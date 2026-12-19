import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSupabaseEnabled, supabase } from './supabaseClient.js';
import {
  LISTING_IMAGES_BUCKET,
  STUDENT_CARDS_BUCKET,
  getSignedStudentCardUrl
} from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'unico-data.json');

export const UNVERIFIED_ORDER_LIMIT = 200000;
export const KNOSPAY_FEE_RATE = 0.05;

export const DEMO_USERS = [
  {
    id: 'u-demo-thpt',
    name: 'Nguyễn Minh Quân',
    role: 'Học sinh THPT',
    school: 'THPT Tùng Thiện',
    contact: 'minhquan.11a1@tungthien.edu.vn',
    verifiedMethod: 'card_and_face',
    verified: true,
    createdAt: '2026-12-01T08:00:00.000Z'
  },
  {
    id: 'u-demo-uni',
    name: 'Trần Đăng Khoa',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Bách Khoa Hà Nội',
    contact: 'khoa.td@hust.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-01T08:30:00.000Z'
  }
];

function loadSeedData() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      if (raw && Array.isArray(raw.listings)) {
        return raw;
      }
    }
  } catch {
    // fallback below
  }
  return {
    users: [...DEMO_USERS],
    listings: [],
    orders: [],
    messages: [],
    reviews: []
  };
}

export const SEED_DATA = loadSeedData();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toUuid(namespace, rawId) {
  const str = String(rawId ?? crypto.randomUUID()).trim();
  if (UUID_REGEX.test(str)) return str.toLowerCase();
  const hash = crypto.createHash('sha256').update(`unico:${namespace}:${str}`).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

const DEMO_UUID_TO_PUBLIC_ID = new Map([
  [toUuid('user', 'u-demo-thpt'), 'u-demo-thpt'],
  [toUuid('user', 'u-demo-uni'), 'u-demo-uni']
]);

export function toPublicUserId(uuidOrId) {
  if (!uuidOrId) return uuidOrId;
  const key = String(uuidOrId).trim().toLowerCase();
  return DEMO_UUID_TO_PUBLIC_ID.get(key) || String(uuidOrId).trim();
}

function getByUuid(map, rawId) {
  if (!rawId) return null;
  const key = String(rawId).trim();
  if (map.has(key)) return map.get(key);
  const pub = toPublicUserId(key);
  if (map.has(pub)) return map.get(pub);
  const asUuid = toUuid('user', key);
  return map.get(asUuid) || map.get(toPublicUserId(asUuid)) || null;
}

function mapUserFromRow(row, verificationRow = null, signedCardUrl = null) {
  const roleLabel = row.role === 'admin'
    ? 'Quản trị viên'
    : (row.role === 'buyer' ? 'Người mua' : 'Học sinh / Sinh viên');
  return {
    id: toPublicUserId(row.id),
    _uuid: row.id,
    name: row.full_name,
    role: roleLabel,
    school: row.school_name || 'Chưa cập nhật trường',
    contact: row.edu_email || row.email,
    email: row.email,
    eduEmail: row.edu_email || null,
    verified: row.verification_status === 'verified',
    verificationStatus: row.verification_status,
    verifiedMethod: row.verification_status === 'verified'
      ? (row.edu_email ? 'edu_email' : 'card_and_face')
      : 'pending_review',
    cardImageUrl: signedCardUrl || verificationRow?.card_image_path || null,
    createdAt: row.created_at
  };
}

function mapListingFromRow(row, userById) {
  const attrs = row.attributes && typeof row.attributes === 'object' ? row.attributes : {};
  const imagesArr = Array.isArray(row.images) ? row.images : [];
  const firstImg = imagesArr.length > 0
    ? (typeof imagesArr[0] === 'string' ? imagesArr[0] : imagesArr[0]?.url)
    : '/products/prod-01.jpg';
  const seller = getByUuid(userById, row.seller_id);
  const legacyId = attrs.legacy_id || row.id;
  const stockValue = row.category === '2hand'
    ? Number(row.stock ?? 0)
    : (attrs.unlimited_stock ? null : (typeof row.stock === 'number' ? row.stock : null));

  return {
    id: legacyId,
    _uuid: row.id,
    title: row.title,
    category: attrs.display_category || (row.category === 'service' ? 'Dịch vụ HSSV' : row.category === 'diy' ? 'Hoa Len & DIY' : 'Đồ 2hand'),
    type: row.category,
    price: Number(row.price || 0),
    oldPrice: attrs.old_price ?? Math.round(Number(row.price || 0) * 1.25),
    school: row.school_name,
    location: attrs.location || 'Giao tại cổng trường',
    condition: attrs.condition || (row.category === 'service' ? 'Nhận lịch linh hoạt' : row.category === 'diy' ? 'Làm thủ công mới 100%' : 'Mới 95%'),
    sellerName: attrs.seller_name || seller?.name || 'Thành viên UniCo',
    sellerId: seller?.id || row.seller_id,
    verifiedSeller: seller ? seller.verified : true,
    featured: Boolean(attrs.featured),
    sold: Number(attrs.sold || 0),
    stock: stockValue,
    status: row.status,
    image: firstImg || '/products/prod-01.jpg',
    images: imagesArr,
    description: row.description || '',
    details: attrs.details && typeof attrs.details === 'object' ? attrs.details : {},
    createdAt: row.created_at
  };
}

function mapOrderRow(row, listingByUuid, userByUuid) {
  const listing = listingByUuid.get(row.listing_id);
  const buyer = userByUuid.get(row.buyer_id);
  const seller = userByUuid.get(row.seller_id);
  const ext = row.dispute_reason && String(row.dispute_reason).startsWith('{')
    ? (() => { try { return JSON.parse(row.dispute_reason); } catch { return {}; } })()
    : {};

  const statusMap = {
    pending: 'awaiting_payment',
    paid: row.is_escrow ? 'escrow_holding' : 'paid',
    completed: 'completed',
    disputed: 'disputed',
    cancelled: 'cancelled'
  };
  const uiStatus = ext.uiStatus || statusMap[row.order_status] || 'awaiting_payment';
  const paymentMethodMap = {
    momo: 'MoMo',
    zalopay: 'ZaloPay',
    vietqr: 'VietQR'
  };
  const items = Array.isArray(ext.items) && ext.items.length > 0
    ? ext.items
    : [{
        id: listing?.id || row.listing_id,
        title: listing?.title || 'Sản phẩm / Dịch vụ UniCo',
        type: listing?.type || '2hand',
        price: Number(row.unit_price || 0),
        school: listing?.school || 'Hà Nội',
        sellerId: seller?.id || row.seller_id,
        sellerName: seller?.name || 'Người bán UniCo',
        image: listing?.image || '/products/prod-01.jpg',
        qty: Number(row.quantity || 1)
      }];

  return {
    id: ext.legacyOrderId || row.id,
    _uuid: row.id,
    orderCode: ext.orderCode || `UC${String(row.id).replace(/[^0-9]/g, '').slice(0, 6).padEnd(6, '8')}`,
    items,
    sellerIds: Array.isArray(ext.sellerIds) && ext.sellerIds.length > 0 ? ext.sellerIds : [seller?.id || row.seller_id],
    subtotal: Number(ext.subtotal ?? row.total_amount ?? 0),
    knosPayFee: Number(ext.knosPayFee ?? 0),
    totalAmount: Number(row.total_amount ?? 0),
    paymentMode: row.is_escrow ? 'knospay_escrow' : 'direct',
    escrowStatus: ext.escrowStatus || (row.is_escrow && uiStatus === 'awaiting_payment' ? 'awaiting_deposit' : row.escrow_status),
    paymentMethod: ext.paymentMethod || paymentMethodMap[row.payment_method] || 'VietQR',
    paymentPayload: ext.paymentPayload || null,
    buyerId: buyer?.id || row.buyer_id,
    buyerName: ext.buyerName || buyer?.name || 'Người mua UniCo',
    buyerSchool: ext.buyerSchool || buyer?.school || 'Chưa xác thực trường',
    buyerVerified: Boolean(buyer?.verified),
    pickupNote: ext.pickupNote || '',
    orderRequirement: ext.orderRequirement || '',
    desiredDeadline: ext.desiredDeadline || '',
    status: uiStatus,
    disputeReason: ext.disputeReason !== undefined ? ext.disputeReason : (row.dispute_reason && !String(row.dispute_reason).startsWith('{') ? row.dispute_reason : ''),
    disputeResolution: ext.disputeResolution || null,
    resolutionNote: ext.resolutionNote || '',
    soldCounted: Boolean(ext.soldCounted ?? (row.order_status === 'completed')),
    stockRestored: Boolean(ext.stockRestored ?? (row.order_status === 'cancelled' && row.escrow_status === 'refunded')),
    reviewed: Boolean(ext.reviewed),
    reviewedItemIds: Array.isArray(ext.reviewedItemIds) ? ext.reviewedItemIds : [],
    statusHistory: Array.isArray(ext.statusHistory) ? ext.statusHistory : [],
    paidAt: ext.paidAt || null,
    releasedAt: ext.releasedAt || null,
    disputedAt: ext.disputedAt || null,
    updatedAt: row.updated_at,
    createdAt: row.created_at
  };
}

function serializeOrderExt(order) {
  return JSON.stringify({
    legacyOrderId: order.id,
    orderCode: order.orderCode,
    items: order.items,
    sellerIds: order.sellerIds,
    subtotal: order.subtotal,
    knosPayFee: order.knosPayFee,
    escrowStatus: order.escrowStatus || null,
    paymentMethod: order.paymentMethod,
    paymentPayload: order.paymentPayload,
    buyerName: order.buyerName,
    buyerSchool: order.buyerSchool,
    pickupNote: order.pickupNote,
    orderRequirement: order.orderRequirement,
    desiredDeadline: order.desiredDeadline,
    uiStatus: order.status,
    disputeReason: order.disputeReason || '',
    disputeResolution: order.disputeResolution || null,
    resolutionNote: order.resolutionNote || '',
    soldCounted: Boolean(order.soldCounted),
    stockRestored: Boolean(order.stockRestored),
    reviewed: Boolean(order.reviewed),
    reviewedItemIds: Array.isArray(order.reviewedItemIds) ? order.reviewedItemIds : [],
    statusHistory: Array.isArray(order.statusHistory) ? order.statusHistory : [],
    paidAt: order.paidAt || null,
    releasedAt: order.releasedAt || null,
    disputedAt: order.disputedAt || null
  });
}

function toDbPaymentMethod(method) {
  const m = String(method || '').toLowerCase();
  if (m.includes('momo')) return 'momo';
  if (m.includes('zalo')) return 'zalopay';
  return 'vietqr';
}

function toDbOrderStatus(uiStatus) {
  if (uiStatus === 'completed') return 'completed';
  if (uiStatus === 'cancelled') return 'cancelled';
  if (uiStatus === 'disputed') return 'disputed';
  if (uiStatus === 'escrow_holding' || uiStatus === 'paid' || uiStatus === 'delivered') return 'paid';
  return 'pending';
}

function toDbEscrowStatus(order) {
  if (!order.isEscrow && order.paymentMode !== 'knospay_escrow') return 'none';
  const allowed = ['none', 'holding', 'delivered', 'released', 'disputed', 'refunded'];
  if (allowed.includes(order.escrowStatus)) return order.escrowStatus;
  if (order.status === 'completed') return 'released';
  if (order.status === 'disputed') return 'disputed';
  if (order.status === 'cancelled') return order.paidAt ? 'refunded' : 'none';
  if (order.status === 'delivered') return 'delivered';
  if (order.status === 'escrow_holding') return 'holding';
  return 'holding';
}

function createSupabaseError(table, err) {
  const code = err?.code || '';
  const rawMsg = err?.message || String(err || 'Unknown Supabase error');
  const isPermError = code === '42501' || /permission denied/i.test(rawMsg);
  const hint = isPermError
    ? ' (Hãy kiểm tra SUPABASE_SERVICE_ROLE_KEY trên Render và chạy backend/sql/fix-permissions.sql trong Supabase SQL Editor)'
    : '';
  const wrapped = new Error(`Lỗi truy vấn bảng ${table} trên Supabase: ${rawMsg}${hint}`);
  wrapped.statusCode = isPermError ? 503 : 500;
  wrapped.code = code;
  wrapped.isPermissionDenied = isPermError;
  return wrapped;
}

export async function checkDatabaseHealth() {
  if (!isSupabaseEnabled() || !supabase) {
    return { ok: true, mode: 'local-json', error: null, permissionDenied: false };
  }
  const startedAt = Date.now();
  const checks = await Promise.all([
    supabase.from('users').select('id', { count: 'exact', head: true }),
    supabase.from('listings').select('id', { count: 'exact', head: true })
  ]);
  const failed = checks.find((c) => c.error);
  if (failed?.error) {
    const err = createSupabaseError(failed === checks[0] ? 'users' : 'listings', failed.error);
    return {
      ok: false,
      mode: 'supabase-relational',
      error: err.message,
      code: err.code || null,
      permissionDenied: Boolean(err.isPermissionDenied),
      latencyMs: Date.now() - startedAt
    };
  }
  return {
    ok: true,
    mode: 'supabase-relational',
    error: null,
    permissionDenied: false,
    counts: {
      users: checks[0].count ?? 0,
      listings: checks[1].count ?? 0
    },
    latencyMs: Date.now() - startedAt
  };
}

export async function readRelationalDb() {
  const [
    { data: userRows, error: uErr },
    { data: verRows, error: vErr },
    { data: listRows, error: lErr },
    { data: orderRows, error: oErr },
    { data: convRows, error: cErr },
    { data: msgRows, error: mErr },
    { data: revRows, error: rErr }
  ] = await Promise.all([
    supabase.from('users').select('*').order('created_at', { ascending: true }),
    supabase.from('student_verifications').select('*').order('created_at', { ascending: false }),
    supabase.from('listings').select('*').order('created_at', { ascending: false }),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('conversations').select('*'),
    supabase.from('messages').select('*').order('created_at', { ascending: true }),
    supabase.from('reviews').select('*').order('created_at', { ascending: false })
  ]);

  for (const [label, err] of [
    ['users', uErr],
    ['student_verifications', vErr],
    ['listings', lErr],
    ['orders', oErr],
    ['conversations', cErr],
    ['messages', mErr],
    ['reviews', rErr]
  ]) {
    if (err) {
      throw createSupabaseError(label, err);
    }
  }

  const latestVerByUser = new Map();
  for (const v of verRows || []) {
    if (!latestVerByUser.has(v.user_id)) latestVerByUser.set(v.user_id, v);
  }

  const nowTs = Date.now();
  const signedUrlCache = readRelationalDb._signedUrlCache || (readRelationalDb._signedUrlCache = new Map());

  const users = await Promise.all(
    (userRows || []).map(async (u) => {
      const ver = latestVerByUser.get(u.id) || null;
      let signedUrl = null;
      if (ver?.card_image_path) {
        const cached = signedUrlCache.get(ver.card_image_path);
        if (cached && cached.expiresAt > nowTs) {
          signedUrl = cached.url;
        } else {
          signedUrl = await getSignedStudentCardUrl(ver.card_image_path, 300);
          if (signedUrl) {
            signedUrlCache.set(ver.card_image_path, { url: signedUrl, expiresAt: nowTs + 240000 });
          }
        }
      }
      return mapUserFromRow(u, ver, signedUrl);
    })
  );

  const userByUuid = new Map();
  for (const u of users) {
    if (u.id) userByUuid.set(u.id, u);
    if (u._uuid) userByUuid.set(u._uuid, u);
  }
  const listings = (listRows || []).map((row) => mapListingFromRow(row, userByUuid));
  const listingByUuid = new Map(listings.map((l) => [l._uuid, l]));
  const listingByLegacyId = new Map(listings.map((l) => [l.id, l]));

  const orders = (orderRows || []).map((row) => mapOrderRow(row, listingByUuid, userByUuid));
  const orderByUuid = new Map(orders.map((o) => [o._uuid, o]));

  const convById = new Map((convRows || []).map((c) => [c.id, c]));
  const messages = (msgRows || []).map((m) => {
    const conv = convById.get(m.conversation_id);
    const lst = conv?.listing_id ? listingByUuid.get(conv.listing_id) : null;
    const sender = userByUuid.get(m.sender_id);
    const isSeller = Boolean(conv && conv.seller_id === m.sender_id);
    return {
      id: m.id,
      listingId: lst?.id || conv?.listing_id || 'general',
      listingTitle: lst?.title || 'Tin đăng UniCo',
      senderRole: isSeller ? 'seller' : 'buyer',
      senderName: sender?.name || 'Thành viên UniCo',
      text: m.content,
      createdAt: m.created_at
    };
  });

  const reviews = (revRows || []).map((r) => {
    const lst = listingByUuid.get(r.listing_id);
    const reviewer = userByUuid.get(r.reviewer_id);
    const matchedOrder = r.order_id ? orderByUuid.get(r.order_id) : null;
    return {
      id: r.id,
      listingId: lst?.id || r.listing_id,
      orderId: matchedOrder?.id || r.order_id || '',
      reviewerName: reviewer?.name || 'Học sinh / Sinh viên',
      reviewerSchool: reviewer?.school || 'Thành viên UniCo',
      rating: Number(r.rating || 5),
      comment: r.comment || '',
      usedKnosPay: Boolean(matchedOrder?.paymentMode === 'knospay_escrow'),
      createdAt: r.created_at
    };
  });

  return {
    users,
    listings,
    orders,
    messages,
    reviews,
    _meta: { userByUuid, listingByUuid, listingByLegacyId }
  };
}

export async function ensureUserInDb(userObj) {
  if (!isSupabaseEnabled() || !supabase) return userObj;
  const userUuid = toUuid('user', userObj.id);
  const contact = String(userObj.contact || userObj.email || `${userObj.id}@unico.local`).trim();
  const isEdu = /\.edu(\.[a-z]{2})?$/i.test(contact);
  const email = contact.includes('@') ? contact.toLowerCase() : `${userUuid}@unico.local`;
  const row = {
    id: userUuid,
    email,
    password_hash: 'managed_by_unico_auth',
    full_name: String(userObj.name || 'Thành viên UniCo').trim(),
    school_name: userObj.school || null,
    role: String(userObj.role || '').toLowerCase().includes('admin') ? 'admin' : 'seller',
    avatar_url: userObj.avatarUrl || null,
    verification_status: userObj.verified ? 'verified' : (userObj.verificationStatus || 'unverified'),
    edu_email: isEdu ? contact.toLowerCase() : null,
    updated_at: new Date().toISOString()
  };
  const { error } = await supabase.from('users').upsert(row, { onConflict: 'id' });
  if (error) {
    if (error.code === '23505') {
      const { error: retryErr } = await supabase
        .from('users')
        .upsert({ ...row, email: `${userUuid}@unico.local` }, { onConflict: 'id' });
      if (retryErr) throw createSupabaseError('users', retryErr);
    } else {
      throw createSupabaseError('users', error);
    }
  }
  return { ...userObj, id: userUuid };
}

export async function recordStudentVerification({ userId, name, role, school, contact, cardPath, verified, verifiedMethod, faceSimilarity = null }) {
  const uUuid = toUuid('user', userId);
  const isEdu = /\.edu(\.[a-z]{2})?$/i.test(String(contact || ''));
  const email = String(contact || '').includes('@')
    ? String(contact).trim().toLowerCase()
    : `${uUuid}@unico.local`;

  const { error: userErr } = await supabase.from('users').upsert({
    id: uUuid,
    email,
    password_hash: 'managed_by_unico_auth',
    full_name: String(name || 'Thành viên HSSV').trim(),
    school_name: String(school || '').trim(),
    role: 'seller',
    verification_status: verified ? 'verified' : 'pending',
    edu_email: isEdu ? String(contact).trim().toLowerCase() : null,
    updated_at: new Date().toISOString()
  }, { onConflict: 'id' });
  if (userErr) {
    if (userErr.code === '23505') {
      const { error: retryErr } = await supabase.from('users').upsert({
        id: uUuid,
        email: `${uUuid}@unico.local`,
        password_hash: 'managed_by_unico_auth',
        full_name: String(name || 'Thành viên HSSV').trim(),
        school_name: String(school || '').trim(),
        role: 'seller',
        verification_status: verified ? 'verified' : 'pending',
        edu_email: isEdu ? String(contact).trim().toLowerCase() : null,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });
      if (retryErr) throw createSupabaseError('users', retryErr);
    } else {
      throw createSupabaseError('users', userErr);
    }
  }

  const scoreSuffix = faceSimilarity !== null && faceSimilarity !== undefined ? ` | Face similarity: ${faceSimilarity}%` : '';

  if (cardPath) {
    const { error: verErr } = await supabase.from('student_verifications').insert({
      user_id: uUuid,
      school_name: String(school || '').trim(),
      edu_email: isEdu ? String(contact).trim().toLowerCase() : null,
      card_image_path: cardPath,
      status: verified ? 'approved' : 'pending',
      reviewer_note: `Method: ${verifiedMethod}${scoreSuffix}`,
      reviewed_at: verified ? new Date().toISOString() : null
    });
    if (verErr) throw createSupabaseError('student_verifications', verErr);
  }

  const signedUrl = cardPath ? await getSignedStudentCardUrl(cardPath, 300) : null;
  return {
    id: uUuid,
    name: String(name || 'Thành viên HSSV').trim(),
    role: String(role || 'Học sinh THPT').trim(),
    school: String(school || '').trim(),
    contact: String(contact || '').trim(),
    verifiedMethod,
    faceSimilarity,
    cardImageUrl: signedUrl || cardPath || null,
    verified: Boolean(verified),
    createdAt: new Date().toISOString()
  };
}

export async function insertListingRelational(listingObj) {
  const sellerUuid = toUuid('user', listingObj.sellerId || 'unico-system-seller');
  await ensureUserInDb({
    id: sellerUuid,
    name: listingObj.sellerName || 'Thành viên UniCo',
    school: listingObj.school || 'Hà Nội',
    verified: Boolean(listingObj.verifiedSeller ?? true)
  });

  const listingUuid = toUuid('listing', listingObj.id);
  const stockNum = listingObj.type === '2hand'
    ? Math.max(0, Number(listingObj.stock ?? 1))
    : Math.max(0, Number(listingObj.stock ?? 99));

  const imagesArr = Array.isArray(listingObj.images) && listingObj.images.length > 0
    ? listingObj.images
    : [{ url: listingObj.image || '/products/prod-01.jpg', path: null }];

  const { data, error } = await supabase
    .from('listings')
    .insert({
      id: listingUuid,
      seller_id: sellerUuid,
      title: listingObj.title,
      description: listingObj.description || '',
      category: listingObj.type || '2hand',
      price: Math.max(0, Math.round(Number(listingObj.price || 0))),
      stock: stockNum,
      school_name: listingObj.school || 'Hà Nội',
      status: listingObj.type === '2hand' && stockNum === 0 ? 'sold' : 'active',
      images: imagesArr,
      attributes: {
        legacy_id: listingObj.id,
        display_category: listingObj.category,
        old_price: listingObj.oldPrice,
        location: listingObj.location,
        condition: listingObj.condition,
        seller_name: listingObj.sellerName,
        featured: Boolean(listingObj.featured),
        sold: Number(listingObj.sold || 0),
        unlimited_stock: listingObj.stock === null || listingObj.stock === undefined,
        details: listingObj.details || {}
      },
      created_at: listingObj.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`Lỗi thêm tin đăng vào bảng listings: ${error.message}`);
  }
  return { ...listingObj, _uuid: data.id };
}

export async function updateListingRelational(listingItem, patchFields) {
  const listingUuid = listingItem._uuid || toUuid('listing', listingItem.id);
  const merged = { ...listingItem, ...patchFields };
  const stockNum = merged.type === '2hand'
    ? Math.max(0, Number(merged.stock ?? 1))
    : Math.max(0, Number(merged.stock ?? 99));

  const imagesArr = Array.isArray(merged.images) && merged.images.length > 0
    ? merged.images
    : [{ url: merged.image || '/products/prod-01.jpg', path: null }];

  const { data, error } = await supabase
    .from('listings')
    .update({
      title: merged.title,
      description: merged.description || '',
      category: merged.type || '2hand',
      price: Math.max(0, Math.round(Number(merged.price || 0))),
      stock: stockNum,
      school_name: merged.school || 'Hà Nội',
      status: merged.type === '2hand' && stockNum === 0 ? 'sold' : 'active',
      images: imagesArr,
      attributes: {
        legacy_id: merged.id,
        display_category: merged.category,
        old_price: merged.oldPrice,
        location: merged.location,
        condition: merged.condition,
        seller_name: merged.sellerName,
        featured: Boolean(merged.featured),
        sold: Number(merged.sold || 0),
        unlimited_stock: merged.stock === null || merged.stock === undefined,
        details: merged.details || {}
      },
      updated_at: new Date().toISOString()
    })
    .eq('id', listingUuid)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Lỗi cập nhật tin đăng trên bảng listings: ${error.message}`);
  }
  return { ...merged, _uuid: data.id };
}

export async function deleteListingRelational(listingItem) {
  const listingUuid = listingItem._uuid || toUuid('listing', listingItem.id);
  const { error } = await supabase.from('listings').delete().eq('id', listingUuid);
  if (error) {
    throw new Error(`Lỗi xóa tin đăng trên bảng listings: ${error.message}`);
  }
}

export async function createOrdersRelational(order, verifiedItems) {
  const buyerUuid = toUuid('user', order.buyerId || 'unico-guest-buyer');
  await ensureUserInDb({
    id: buyerUuid,
    name: order.buyerName || 'Khách vãng lai',
    school: order.buyerSchool || 'Chưa xác thực trường',
    verified: Boolean(order.buyerVerified)
  });

  const isEscrow = order.paymentMode === 'knospay_escrow';
  const dbPayment = toDbPaymentMethod(order.paymentMethod);

  for (const bought of verifiedItems) {
    const listingUuid = bought._uuid || toUuid('listing', bought.id);
    const sellerUuid = toUuid('user', bought.sellerId || 'unico-system-seller');
    await ensureUserInDb({
      id: sellerUuid,
      name: bought.sellerName || 'Người bán UniCo',
      school: bought.school || 'Hà Nội',
      verified: true
    });

    if (bought.type === '2hand') {
      const { data: cur } = await supabase
        .from('listings')
        .select('stock')
        .eq('id', listingUuid)
        .single();
      const nextStock = Math.max(0, Number(cur?.stock ?? 1) - Number(bought.qty || 1));
      await supabase
        .from('listings')
        .update({
          stock: nextStock,
          status: nextStock === 0 ? 'sold' : 'active',
          updated_at: new Date().toISOString()
        })
        .eq('id', listingUuid);
    }

    const lineAmount = Number(bought.price || 0) * Number(bought.qty || 1);
    const orderUuid = verifiedItems.length === 1 ? toUuid('order', order.id) : toUuid('order', `${order.id}:${bought.id}`);

    const { error } = await supabase.from('orders').insert({
      id: orderUuid,
      listing_id: listingUuid,
      buyer_id: buyerUuid,
      seller_id: sellerUuid,
      quantity: Number(bought.qty || 1),
      unit_price: Number(bought.price || 0),
      total_amount: verifiedItems.length === 1 ? Number(order.totalAmount || lineAmount) : lineAmount,
      payment_method: dbPayment,
      is_escrow: isEscrow,
      escrow_status: isEscrow ? 'holding' : 'none',
      order_status: toDbOrderStatus(order.status),
      dispute_reason: serializeOrderExt(order),
      created_at: order.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    if (error) {
      throw new Error(`Lỗi tạo đơn hàng trên bảng orders: ${error.message}`);
    }
  }
}

export async function updateOrderRelational(order) {
  const orderUuid = order._uuid || toUuid('order', order.id);
  const { error } = await supabase
    .from('orders')
    .update({
      is_escrow: order.paymentMode === 'knospay_escrow',
      escrow_status: toDbEscrowStatus(order),
      order_status: toDbOrderStatus(order.status),
      dispute_reason: serializeOrderExt(order),
      updated_at: new Date().toISOString()
    })
    .eq('id', orderUuid);
  if (error) {
    throw new Error(`Lỗi cập nhật đơn hàng trên bảng orders: ${error.message}`);
  }
}

export async function insertMessageRelational({ listingId, listingUuid, senderRole, senderName, text }) {
  const senderUuid = toUuid('user', senderRole === 'seller' ? 'u-demo-uni' : 'u-demo-thpt');
  await ensureUserInDb({
    id: senderUuid,
    name: senderName || 'Thành viên UniCo',
    school: 'UniCo Campus',
    verified: true
  });

  const safeListingUuid = listingUuid || (listingId && listingId !== 'general' ? toUuid('listing', listingId) : null);
  const sellerUuid = toUuid('user', 'u-demo-uni');
  const buyerUuid = toUuid('user', 'u-demo-thpt');
  const convUuid = toUuid('conversation', `${safeListingUuid || 'general'}:${buyerUuid}:${sellerUuid}`);

  await supabase.from('conversations').upsert({
    id: convUuid,
    listing_id: safeListingUuid,
    buyer_id: buyerUuid,
    seller_id: sellerUuid,
    last_message_at: new Date().toISOString()
  }, { onConflict: 'id' });

  const msgUuid = toUuid('message', `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const now = new Date().toISOString();
  const { error } = await supabase.from('messages').insert({
    id: msgUuid,
    conversation_id: convUuid,
    sender_id: senderUuid,
    content: text,
    is_read: false,
    created_at: now
  });

  if (error) {
    throw new Error(`Lỗi lưu tin nhắn vào bảng messages: ${error.message}`);
  }
  return { id: msgUuid, createdAt: now };
}

export async function insertReviewRelational({ listingUuid, orderUuid, reviewerName, reviewerSchool, rating, comment }) {
  const reviewerKey = `reviewer:${reviewerName}:${Date.now()}`;
  const reviewerUuid = toUuid('user', reviewerKey);
  await ensureUserInDb({
    id: reviewerUuid,
    name: reviewerName || 'Học sinh / Sinh viên',
    school: reviewerSchool || 'Hà Nội',
    verified: true
  });

  const sellerUuid = toUuid('user', 'u-demo-uni');
  let targetOrderUuid = orderUuid;

  if (!targetOrderUuid) {
    targetOrderUuid = toUuid('order', `direct-review-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    await supabase.from('orders').insert({
      id: targetOrderUuid,
      listing_id: listingUuid,
      buyer_id: reviewerUuid,
      seller_id: sellerUuid,
      quantity: 1,
      unit_price: 0,
      total_amount: 0,
      payment_method: 'vietqr',
      is_escrow: false,
      escrow_status: 'none',
      order_status: 'completed'
    });
  }

  const revUuid = toUuid('review', `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const now = new Date().toISOString();
  const { error } = await supabase.from('reviews').insert({
    id: revUuid,
    order_id: targetOrderUuid,
    listing_id: listingUuid,
    reviewer_id: reviewerUuid,
    seller_id: sellerUuid,
    rating,
    comment,
    created_at: now
  });

  if (error) {
    throw new Error(`Lỗi lưu đánh giá vào bảng reviews: ${error.message}`);
  }
  return { id: revUuid, createdAt: now };
}

export async function resetRelationalDb() {
  await supabase.from('reviews').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('messages').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('conversations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('orders').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('student_verifications').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('listings').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  const seed = loadSeedData();
  for (const u of seed.users || []) {
    await ensureUserInDb(u);
  }
  for (const l of seed.listings || []) {
    await insertListingRelational(l);
  }
  for (const m of seed.messages || []) {
    await insertMessageRelational({
      listingId: m.listingId,
      senderRole: m.senderRole,
      senderName: m.senderName,
      text: m.text
    });
  }
  return readRelationalDb();
}

export { isSupabaseEnabled, supabase, LISTING_IMAGES_BUCKET, STUDENT_CARDS_BUCKET };
