import {
  DEMO_USERS,
  KNOSPAY_FEE_RATE,
  UNVERIFIED_ORDER_LIMIT
} from '../data/constants';

const STATIC_DB_KEY = 'unico_static_db_v3';

let cachedSeedPromise = null;
async function cloneSeed() {
  if (!cachedSeedPromise) {
    cachedSeedPromise = import('../data/seedData').then((m) => m.SEED_DATA);
  }
  const seed = await cachedSeedPromise;
  return JSON.parse(JSON.stringify(seed));
}

const API_BASE_URL = String(import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');

function resolveApiUrl(url) {
  if (!API_BASE_URL || typeof url !== 'string' || !url.startsWith('/')) return url;
  return `${API_BASE_URL}${url}`;
}

export function normalizeAssetUrl(url) {
  if (typeof url === 'string' && url.startsWith('/uploads/')) {
    return API_BASE_URL ? `${API_BASE_URL}${url}` : url;
  }
  if (typeof url === 'string' && url.startsWith('/products/')) {
    return `.${url}`;
  }
  return url;
}

function normalizeListing(item) {
  if (!item || typeof item !== 'object') return item;
  const normalizedImages = Array.isArray(item.images)
    ? item.images
        .map((img) => {
          if (typeof img === 'string') return normalizeAssetUrl(img);
          if (img && typeof img === 'object' && typeof img.url === 'string') {
            return normalizeAssetUrl(img.url);
          }
          return '';
        })
        .filter(Boolean)
    : [];
  const next = { ...item, image: normalizeAssetUrl(item.image) || normalizedImages[0] || '' };
  if (normalizedImages.length > 0) {
    next.images = normalizedImages;
  }
  return next;
}

function normalizeOrder(ord) {
  if (!ord || typeof ord !== 'object') return ord;
  return {
    ...ord,
    items: Array.isArray(ord.items)
      ? ord.items.map((it) => (it && typeof it === 'object' ? { ...it, image: normalizeAssetUrl(it.image) } : it))
      : []
  };
}

async function readStaticDb() {
  try {
    const raw = localStorage.getItem(STATIC_DB_KEY);
    if (!raw) {
      const initial = await cloneSeed();
      try {
        localStorage.setItem(STATIC_DB_KEY, JSON.stringify(initial));
      } catch {
        // Bỏ qua nếu bộ nhớ trình duyệt đầy
      }
      return initial;
    }
    const parsed = JSON.parse(raw);
    const needsSeed = !Array.isArray(parsed.listings) || !Array.isArray(parsed.users) || !Array.isArray(parsed.messages) || !Array.isArray(parsed.reviews);
    const fallbackSeed = needsSeed ? await cloneSeed() : null;
    const listings = (Array.isArray(parsed.listings) ? parsed.listings : fallbackSeed.listings).map((item) => ({
      ...normalizeListing(item),
      stock: item.type === '2hand' ? (typeof item.stock === 'number' ? item.stock : 1) : (item.stock ?? null)
    }));
    const orders = (Array.isArray(parsed.orders) ? parsed.orders : []).map((ord) =>
      normalizeOrder({
        ...ord,
        reviewedItemIds: Array.isArray(ord.reviewedItemIds) ? ord.reviewedItemIds : [],
        statusHistory: Array.isArray(ord.statusHistory) ? ord.statusHistory : []
      })
    );
    return {
      users: Array.isArray(parsed.users) ? parsed.users : fallbackSeed.users,
      listings,
      orders,
      messages: Array.isArray(parsed.messages) ? parsed.messages : fallbackSeed.messages,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : fallbackSeed.reviews
    };
  } catch {
    return cloneSeed();
  }
}

function writeStaticDb(db) {
  try {
    localStorage.setItem(STATIC_DB_KEY, JSON.stringify(db));
  } catch {
    // Bỏ qua nếu bộ nhớ trình duyệt đầy
  }
}


const API_SNAPSHOT_KEY = 'unico_api_snapshot_v1';

function writeInstantSnapshot(patch) {
  try {
    const raw = localStorage.getItem(API_SNAPSHOT_KEY);
    const cur = raw ? JSON.parse(raw) : {};
    localStorage.setItem(API_SNAPSHOT_KEY, JSON.stringify({ ...cur, ...patch, savedAt: Date.now() }));
  } catch {
    // Bỏ qua nếu bộ nhớ trình duyệt đầy
  }
}

export async function readInstantSnapshot() {
  try {
    const raw = localStorage.getItem(API_SNAPSHOT_KEY);
    if (raw) {
      const snap = JSON.parse(raw);
      if (Array.isArray(snap.listings) && snap.listings.length > 0) {
        return {
          listings: snap.listings.map(normalizeListing),
          orders: Array.isArray(snap.orders) ? snap.orders.map(normalizeOrder) : [],
          messages: Array.isArray(snap.messages) ? snap.messages : [],
          reviews: Array.isArray(snap.reviews) ? snap.reviews : []
        };
      }
    }
  } catch {
    // fallback to static seed
  }
  const db = await readStaticDb();
  return {
    listings: enrichListings([...db.listings], db.reviews),
    orders: db.orders || [],
    messages: db.messages || [],
    reviews: db.reviews || []
  };
}

export async function syncStaticUser(userObj) {
  if (!userObj?.id) return;
  const db = await readStaticDb();
  const idx = db.users.findIndex((u) => u.id === userObj.id);
  if (idx === -1) db.users.push(userObj);
  else db.users[idx] = { ...db.users[idx], ...userObj };
  writeStaticDb(db);
}

async function resetStaticDb() {
  const fresh = await cloneSeed();
  writeStaticDb(fresh);
  return fresh;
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
    return { ...normalizeListing(item), reviewCount, avgRating };
  });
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
      // fallback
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

function fileToDataUrl(file) {
  if (!file || typeof FileReader === 'undefined') return Promise.resolve('');
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function isNetworkFallbackError(err) {
  return Boolean(err && err.isNetworkOrStatic);
}

const TRANSIENT_WAKEUP_STATUSES = new Set([502, 503, 504, 520, 521, 522, 524]);
const COLD_START_RETRY_DELAYS = [1500, 3000, 4500, 6000, 8000];
const COLD_START_TIMEOUTS = [12000, 15000, 18000, 20000, 20000, 20000];

let backendReady = false;
let inflightWakeupPromise = null;

export function hasRemoteApi() {
  return Boolean(API_BASE_URL);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  if (typeof AbortController === 'undefined') {
    return fetch(url, options);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function requestJson(url, options = {}, config = {}) {
  const targetUrl = resolveApiUrl(url);
  const method = String(options.method || 'GET').toUpperCase();
  const isHealthCheck = url.startsWith('/api/health');
  const isReadOrHealth = method === 'GET' || isHealthCheck;
  const canRetryWakeup = Boolean(API_BASE_URL) && (isReadOrHealth || config.allowRetry);
  const maxAttempts = canRetryWakeup ? (config.maxAttempts || (isHealthCheck ? 6 : 5)) : 1;

  // Khi Render vừa ngủ đông và có nhiều GET song song lúc mở trang, đợi health wake-up dùng chung
  if (!isHealthCheck && Boolean(API_BASE_URL) && !backendReady && inflightWakeupPromise && isReadOrHealth) {
    try {
      await inflightWakeupPromise;
    } catch {
      // Tiếp tục thử gọi trực tiếp để có thể fallback sạch nếu offline
    }
  }

  let res = null;
  let lastErr = null;
  let lastJson = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      res = await fetchWithTimeout(targetUrl, options, COLD_START_TIMEOUTS[attempt] || 18000);
      if (TRANSIENT_WAKEUP_STATUSES.has(res.status)) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) { 
          lastJson = await res.clone().json().catch(() => null);
          // Nếu backend đã tỉnh nhưng báo lỗi quyền Supabase 42501, không cần chờ retry cold-start
          if (lastJson?.permissionDenied) {
            break;
          }
        }
        if (canRetryWakeup && attempt < maxAttempts - 1) {
          await sleep(COLD_START_RETRY_DELAYS[attempt] || 4000);
          continue;
        }
      }
      break;
    } catch (err) {
      lastErr = err;
      if (canRetryWakeup && attempt < maxAttempts - 1) {
        await sleep(COLD_START_RETRY_DELAYS[attempt] || 4000);
        continue;
      }
      const netErr = new Error('Không thể kết nối máy chủ API.');
      netErr.isNetworkOrStatic = true;
      throw netErr;
    }
  }

  if (!res) {
    const netErr = new Error(lastErr?.message || 'Không thể kết nối máy chủ API.');
    netErr.isNetworkOrStatic = true;
    throw netErr;
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (TRANSIENT_WAKEUP_STATUSES.has(res.status)) {
      const wakeupErr = new Error(`Máy chủ Render đang khởi động (${res.status}).`);
      wakeupErr.isNetworkOrStatic = true;
      throw wakeupErr;
    }
    const staticErr = new Error('Đang chạy ở chế độ bản tĩnh GitHub Pages.');
    staticErr.isNetworkOrStatic = true;
    throw staticErr;
  }

  const data = lastJson || (await res.json().catch(() => ({})));

  if (TRANSIENT_WAKEUP_STATUSES.has(res.status)) {
    if (data?.permissionDenied) {
      const permErr = new Error(data.dbError || data.error || 'Lỗi phân quyền Supabase (42501).');
      permErr.status = res.status;
      permErr.permissionDenied = true;
      throw permErr;
    }
    const wakeupErr = new Error(data.dbError || data.error || `Máy chủ Render đang khởi động (${res.status}).`);
    wakeupErr.isNetworkOrStatic = true;
    throw wakeupErr;
  }

  if (!res.ok) {
    const apiErr = new Error(data.error || data.dbError || `Lỗi kết nối API (${res.status})`);
    apiErr.status = res.status;
    throw apiErr;
  }

  backendReady = true;
  return data;
}

export async function checkBackendHealth({ quick = false } = {}) {
  const run = async () => {
    try {
      const data = await requestJson('/api/health', {}, { maxAttempts: quick ? 2 : 6 });
      const ok = Boolean(data.ok) && data.dbOk !== false;
      backendReady = ok;
      return {
        ok,
        dbOk: data.dbOk !== false,
        dbError: data.dbError || null,
        permissionDenied: Boolean(data.permissionDenied),
        storageMode: data.storageMode || 'supabase-relational',
        unverifiedOrderLimit: Number(data.unverifiedOrderLimit) || UNVERIFIED_ORDER_LIMIT,
        knosPayFeeRate: Number(data.knosPayFeeRate) || KNOSPAY_FEE_RATE,
        demoUsers: Array.isArray(data.demoUsers) ? data.demoUsers : DEMO_USERS
      };
    } catch (err) {
      backendReady = false;
      return {
        ok: false,
        dbOk: false,
        dbError: err?.message || null,
        permissionDenied: Boolean(err?.permissionDenied),
        isWakeup: Boolean(err?.isNetworkOrStatic),
        unverifiedOrderLimit: UNVERIFIED_ORDER_LIMIT,
        knosPayFeeRate: KNOSPAY_FEE_RATE,
        demoUsers: DEMO_USERS
      };
    }
  };

  if (!quick && !inflightWakeupPromise) {
    inflightWakeupPromise = run().finally(() => {
      inflightWakeupPromise = null;
    });
    return inflightWakeupPromise;
  }
  return run();
}

export async function resetDemoData() {
  try {
    return await requestJson('/api/demo/reset', { method: 'POST' });
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const fresh = await resetStaticDb();
    return {
      ok: true,
      message: 'Đã khôi phục toàn bộ dữ liệu mẫu UniCo.',
      counts: {
        listings: fresh.listings.length,
        orders: fresh.orders.length,
        messages: fresh.messages.length,
        reviews: fresh.reviews.length
      }
    };
  }
}

export async function fetchBootstrap() {
  try {
    const data = await requestJson('/api/bootstrap', {}, { maxAttempts: 2 });
    const listings = (data.listings || []).map(normalizeListing);
    const orders = (data.orders || []).map(normalizeOrder);
    const messages = Array.isArray(data.messages) ? data.messages : [];
    const reviews = Array.isArray(data.reviews) ? data.reviews : [];
    writeInstantSnapshot({ listings, orders, messages, reviews });
    return { listings, orders, messages, reviews, online: true };
  } catch {
    return null;
  }
}

export async function fetchListings({ type = 'all', q = '', category = 'all', sort = 'newest', school = 'all' } = {}) {
  const params = new URLSearchParams({ type, q, category, sort, school });
  try {
    const data = await requestJson(`/api/listings?${params.toString()}`);
    const items = (data.items || []).map(normalizeListing);
    if ((!type || type === 'all') && (!category || category === 'all') && !q) {
      writeInstantSnapshot({ listings: items });
    }
    return { items, online: true };
  } catch {
    const db = await readStaticDb();
    let items = enrichListings([...db.listings], db.reviews);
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
      items = items.filter(
        (item) =>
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

    return { items, online: false };
  }
}

export async function createListing(payload, actorId = '') {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (key === 'details' && typeof value === 'object') {
      formData.append('details', JSON.stringify(value));
    } else {
      formData.append(key, value);
    }
  });
  const headers = actorId ? { 'x-user-id': actorId } : {};
  try {
    const data = await requestJson('/api/listings', {
      method: 'POST',
      headers,
      body: formData
    });
    return normalizeListing(data.item);
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const db = await readStaticDb();
    const actorUser = actorId ? db.users.find((u) => u.id === actorId) : null;
    const isVerified = actorUser ? Boolean(actorUser.verified) : Boolean(payload.verifiedSeller);
    if (!isVerified) {
      throw new Error('Tài khoản chưa xác thực HSSV chỉ được xem và mua đơn giá trị thấp. Vui lòng xác thực HSSV để đăng bán.');
    }
    const title = String(payload.title || '').trim();
    const price = Number(payload.price || 0);
    if (!title || !Number.isFinite(price) || price <= 0) {
      throw new Error('Thiếu tên tin đăng hoặc giá bán hợp lệ.');
    }
    const type = ['2hand', 'service', 'diy'].includes(payload.type) ? payload.type : '2hand';
    const rawStock = Number(payload.stock);
    const parsedStock = type === '2hand' ? (Number.isFinite(rawStock) && rawStock >= 1 ? Math.floor(rawStock) : 1) : null;
    const uploadedUrl = payload.imageFile ? await fileToDataUrl(payload.imageFile) : '';
    const newListing = {
      id: `lst-${Date.now()}`,
      title,
      category: String(payload.category || (type === 'service' ? 'Dịch vụ HSSV' : type === 'diy' ? 'Hoa Len & DIY' : 'Đồ 2hand')).trim(),
      type,
      price,
      oldPrice: Number(payload.oldPrice) > price ? Number(payload.oldPrice) : Math.round(price * 1.25),
      school: String(payload.school || actorUser?.school || 'Trường HSSV').trim(),
      location: String(payload.location || 'Giao tại cổng trường').trim(),
      condition: String(payload.condition || (type === 'service' ? 'Nhận lịch linh hoạt' : type === 'diy' ? 'Làm thủ công mới 100%' : 'Mới 95%')).trim(),
      sellerName: String(payload.sellerName || actorUser?.name || 'Thành viên UniCo').trim(),
      sellerId: String(actorUser?.id || actorId || payload.sellerId || 'u-local').trim(),
      verifiedSeller: true,
      featured: false,
      sold: 0,
      stock: parsedStock,
      image: uploadedUrl || normalizeAssetUrl(String(payload.imageUrl || '').trim()) || './products/prod-01.jpg',
      description: String(payload.description || 'Tin đăng trực tiếp trên chợ học sinh sinh viên UniCo.').trim(),
      details: parseDetailsField(payload, type),
      createdAt: new Date().toISOString()
    };
    db.listings.unshift(newListing);
    writeStaticDb(db);
    return { ...newListing, reviewCount: 0, avgRating: 0 };
  }
}

export async function updateListing(id, payload, actorId = '') {
  try {
    if (payload?.imageFile) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        if (value === undefined || value === null || (value === '' && key !== 'oldPrice')) return;
        if (key === 'details' && typeof value === 'object') {
          formData.append('details', JSON.stringify(value));
        } else {
          formData.append(key, value);
        }
      });
      const headers = actorId ? { 'x-user-id': actorId } : {};
      const data = await requestJson(`/api/listings/${id}`, {
        method: 'PATCH',
        headers,
        body: formData
      });
      return normalizeListing(data.item);
    }
    const { imageFile: _ignored, ...jsonPayload } = payload || {};
    const headers = { 'Content-Type': 'application/json' };
    if (actorId) headers['x-user-id'] = actorId;
    const data = await requestJson(`/api/listings/${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(jsonPayload)
    });
    return normalizeListing(data.item);
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const db = await readStaticDb();
    const idx = db.listings.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error('Không tìm thấy tin đăng.');
    const actorUser = actorId ? db.users.find((u) => u.id === actorId) : null;
    if (!actorId || !actorUser?.verified) {
      throw new Error('Bạn cần đăng nhập tài khoản HSSV đã xác thực để chỉnh sửa tin đăng.');
    }
    if (db.listings[idx].sellerId !== actorUser.id) {
      throw new Error('Bạn chỉ được phép chỉnh sửa tin đăng do chính tài khoản mình tạo.');
    }
    const body = payload || {};
    const allowed = ['title', 'price', 'oldPrice', 'category', 'type', 'school', 'location', 'condition', 'description'];
    for (const key of allowed) {
      if (body[key] !== undefined) {
        if (key === 'price') {
          const p = Number(body[key]);
          if (!Number.isFinite(p) || p <= 0) throw new Error('Giá bán phải lớn hơn 0đ.');
          db.listings[idx][key] = p;
          if (body.oldPrice === undefined && db.listings[idx].oldPrice && Number(db.listings[idx].oldPrice) <= p) {
            db.listings[idx].oldPrice = Math.round(p * 1.25);
          }
        } else if (key === 'oldPrice') {
          if (body[key] === '' || body[key] === null) {
            db.listings[idx].oldPrice = null;
          } else {
            const op = Number(body[key]);
            db.listings[idx].oldPrice = Number.isFinite(op) && op > Number(db.listings[idx].price || 0) ? op : null;
          }
        } else if (key === 'type') {
          if (['2hand', 'service', 'diy'].includes(body[key])) db.listings[idx][key] = body[key];
        } else {
          db.listings[idx][key] = String(body[key]).trim();
        }
      }
    }
    if (body.imageFile) {
      const dataUrl = await fileToDataUrl(body.imageFile);
      if (dataUrl) db.listings[idx].image = dataUrl;
    }
    if (db.listings[idx].type === '2hand') {
      if (body.stock !== undefined && body.stock !== '') {
        const s = Number(body.stock);
        db.listings[idx].stock = Number.isFinite(s) && s >= 0 ? Math.floor(s) : 1;
      } else if (typeof db.listings[idx].stock !== 'number') {
        db.listings[idx].stock = 1;
      }
    } else {
      db.listings[idx].stock = null;
    }
    if (body.details && typeof body.details === 'object') {
      db.listings[idx].details = { ...(db.listings[idx].details || {}), ...body.details };
    }
    writeStaticDb(db);
    return db.listings[idx];
  }
}

export async function deleteListing(id, actorId = '') {
  const headers = actorId ? { 'x-user-id': actorId } : {};
  try {
    return await requestJson(`/api/listings/${id}`, { method: 'DELETE', headers });
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const db = await readStaticDb();
    const target = db.listings.find((x) => x.id === id);
    if (!target) throw new Error('Không tìm thấy tin đăng để xóa.');
    const actorUser = actorId ? db.users.find((u) => u.id === actorId) : null;
    if (!actorId || !actorUser?.verified) {
      throw new Error('Bạn cần tài khoản HSSV đã xác thực để xóa tin đăng.');
    }
    if (target.sellerId !== actorUser.id) {
      throw new Error('Bạn chỉ được phép xóa tin đăng của chính mình.');
    }
    db.listings = db.listings.filter((x) => x.id !== id);
    writeStaticDb(db);
    return { deleted: true, id };
  }
}

export async function verifyStudentAccount({ existingUserId = '', name, role, school, contact, faceMatched, faceSimilarity = null, studentCardFile }) {
  const cleanExistingId = String(existingUserId || '').trim();
  const formData = new FormData();
  if (cleanExistingId && cleanExistingId !== 'guest') {
    formData.append('userId', cleanExistingId);
  }
  formData.append('name', name || '');
  formData.append('role', role || 'Học sinh THPT');
  formData.append('school', school || '');
  formData.append('contact', contact || '');
  formData.append('faceMatched', String(Boolean(faceMatched)));
  if (faceSimilarity !== null && faceSimilarity !== undefined) {
    formData.append('faceSimilarity', String(faceSimilarity));
  }
  if (studentCardFile) {
    formData.append('studentCardFile', studentCardFile);
  }
  try {
    const headers = cleanExistingId && cleanExistingId !== 'guest' ? { 'x-user-id': cleanExistingId } : {};
    return await requestJson('/api/auth/verify-student', {
      method: 'POST',
      headers,
      body: formData
    });
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const cleanSchool = String(school || '').trim();
    const cleanContact = String(contact || '').trim();
    if (!cleanSchool || !cleanContact) {
      throw new Error('Vui lòng nhập tên trường và email .edu hoặc SĐT/liên hệ.');
    }
    const isEduEmail = /\.edu(\.[a-z]{2})?$/i.test(cleanContact) || cleanContact.toLowerCase().endsWith('.edu.vn');
    const hasCardAndFace = Boolean(studentCardFile) && Boolean(faceMatched);
    const verified = isEduEmail || hasCardAndFace;
    const db = await readStaticDb();
    const targetId = cleanExistingId && cleanExistingId !== 'guest' ? cleanExistingId : `u-${Date.now()}`;
    const existingIdx = db.users.findIndex((u) => u.id === targetId);
    const prevUser = existingIdx !== -1 ? db.users[existingIdx] : null;
    const user = {
      ...(prevUser || {}),
      id: prevUser?.id || targetId,
      name: String(name || '').trim() || 'Thành viên HSSV',
      role: String(role || 'Học sinh THPT').trim(),
      school: cleanSchool,
      contact: cleanContact,
      verifiedMethod: isEduEmail ? 'edu_email' : (hasCardAndFace ? 'card_and_face' : 'pending_review'),
      faceSimilarity: faceSimilarity !== null && faceSimilarity !== undefined ? Number(faceSimilarity) : null,
      cardImageUrl: prevUser?.cardImageUrl || null,
      verified,
      createdAt: prevUser?.createdAt || new Date().toISOString()
    };
    if (existingIdx !== -1) db.users[existingIdx] = user;
    else db.users.push(user);
    writeStaticDb(db);
    return {
      user,
      message: verified
        ? 'Đã xác thực tài khoản HSSV thành công! Bạn đã mở khóa đăng bán & mua đơn không giới hạn.'
        : 'Tài khoản chưa đủ điều kiện xác thực ngay (chỉ mua được đơn <= 200.000đ). Hãy dùng email .edu/.edu.vn hoặc tải ảnh thẻ HSSV.'
    };
  }
}

export async function fetchOrders() {
  try {
    const data = await requestJson('/api/orders');
    const normOrders = (data.orders || []).map(normalizeOrder);
    writeInstantSnapshot({ orders: normOrders });
    return normOrders;
  } catch {
    return (await readStaticDb()).orders;
  }
}

export async function createOrder(orderInput) {
  try {
    const data = await requestJson('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderInput)
    });
    return normalizeOrder(data.order);
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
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
    } = orderInput || {};

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Giỏ hàng đang trống.');
    }
    const db = await readStaticDb();
    const actorUser = buyerId && buyerId !== 'guest' ? db.users.find((u) => u.id === buyerId) : null;
    const effectiveBuyerVerified = actorUser ? Boolean(actorUser.verified) : Boolean(buyerVerified);
    const effectiveBuyerId = actorUser?.id || String(buyerId || 'guest').trim() || 'guest';

    const aggregatedQty = new Map();
    for (const cartItem of items) {
      const itemId = String(cartItem?.id || '').trim();
      const qty = Math.max(1, Math.floor(Number(cartItem?.qty || 1)));
      if (!itemId) throw new Error('Dữ liệu sản phẩm trong giỏ hàng không hợp lệ.');
      aggregatedQty.set(itemId, (aggregatedQty.get(itemId) || 0) + qty);
    }

    const verifiedItems = [];
    for (const [itemId, qty] of aggregatedQty.entries()) {
      const found = db.listings.find((l) => l.id === itemId);
      if (!found) throw new Error(`Tin đăng (${itemId}) không còn tồn tại trên hệ thống.`);
      if (found.sellerId && found.sellerId === effectiveBuyerId) {
        throw new Error('Bạn không thể tự đặt mua tin đăng của chính mình.');
      }
      if (found.type === '2hand') {
        const avail = typeof found.stock === 'number' ? found.stock : 1;
        if (avail <= 0) throw new Error(`Món 2hand "${found.title}" đã có người đặt mua.`);
        if (qty > avail) throw new Error(`Món 2hand "${found.title}" chỉ còn ${avail} sản phẩm.`);
      }
      verifiedItems.push({
        id: found.id,
        title: found.title,
        type: found.type,
        price: Number(found.price),
        school: found.school,
        sellerId: found.sellerId || 'u-local',
        sellerName: found.sellerName,
        image: normalizeAssetUrl(found.image),
        qty
      });
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    if (!effectiveBuyerVerified && subtotal > UNVERIFIED_ORDER_LIMIT) {
      throw new Error(
        `Tài khoản chưa xác thực HSSV chỉ được mua đơn giá trị thấp tối đa ${UNVERIFIED_ORDER_LIMIT.toLocaleString('vi-VN')}đ. Vui lòng xác thực HSSV để đặt đơn ${subtotal.toLocaleString('vi-VN')}đ.`
      );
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

    for (const bought of verifiedItems) {
      const found = db.listings.find((l) => l.id === bought.id);
      if (found && found.type === '2hand') {
        const avail = typeof found.stock === 'number' ? found.stock : 1;
        found.stock = Math.max(0, avail - bought.qty);
      }
    }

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

    const order = {
      id: `ord-${Date.now()}`,
      orderCode,
      items: verifiedItems,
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

    db.orders.unshift(order);
    writeStaticDb(db);
    return order;
  }
}

export async function confirmOrderPayment(orderId, actorId = '') {
  const headers = actorId ? { 'x-user-id': actorId } : {};
  try {
    const data = await requestJson(`/api/orders/${orderId}/confirm-payment`, {
      method: 'POST',
      headers
    });
    return normalizeOrder(data.order);
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const db = await readStaticDb();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Không tìm thấy đơn hàng.');
    const ord = db.orders[idx];
    if (!actorId || actorId === 'guest') {
      throw new Error('Vui lòng đăng nhập để xác nhận thanh toán.');
    }
    if (ord.buyerId && ord.buyerId !== 'guest' && ord.buyerId !== actorId) {
      throw new Error('Chỉ người mua của đơn hàng này mới có quyền xác nhận thanh toán.');
    }
    if (ord.status !== 'awaiting_payment' && !(ord.paymentMode === 'direct' && ord.status === 'confirmed_pickup')) {
      throw new Error('Đơn hàng không ở trạng thái chờ thanh toán.');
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
    ord.statusHistory.push({
      status: ord.status,
      actorRole: 'buyer',
      at: now,
      note: ord.paymentMode === 'knospay_escrow' ? 'KnosPay đã nhận và giữ tiền trung gian' : 'Đã xác nhận thanh toán trực tiếp'
    });
    writeStaticDb(db);
    return ord;
  }
}

export async function updateOrderStatus(orderId, status, options = {}) {
  const opts = typeof options === 'string' ? { disputeReason: options } : (options || {});
  const { disputeReason = '', actorRole = 'buyer', resolutionNote = '', actorId = '' } = opts;
  const headers = { 'Content-Type': 'application/json' };
  if (actorId) headers['x-user-id'] = actorId;
  try {
    const data = await requestJson(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status, disputeReason, actorRole, resolutionNote })
    });
    return normalizeOrder(data.order);
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const db = await readStaticDb();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Không tìm thấy đơn hàng.');
    const ord = db.orders[idx];
    if (!actorId || actorId === 'guest') {
      throw new Error('Vui lòng đăng nhập để thao tác trên đơn hàng.');
    }
    if (ord.status === 'completed' || ord.status === 'cancelled') {
      throw new Error('Đơn hàng đã ở trạng thái kết thúc, không thể thay đổi thêm.');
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
    if (!(allowedTransitions[ord.status] || []).includes(status)) {
      throw new Error(`Không thể chuyển trạng thái đơn từ "${ord.status}" sang "${status}".`);
    }
    const isOrderSeller = Boolean(Array.isArray(ord.sellerIds) && ord.sellerIds.includes(actorId));
    const isOrderBuyer = !ord.buyerId || ord.buyerId === 'guest' ? true : ord.buyerId === actorId;
    if (status === 'delivered' && (actorRole !== 'seller' || (ord.sellerIds?.length && !isOrderSeller))) {
      throw new Error('Chỉ người bán của đơn hàng này mới có quyền báo đã bàn giao.');
    }
    if (status === 'completed' && ord.paymentMode === 'knospay_escrow' && actorRole === 'seller') {
      throw new Error('Người bán không thể tự giải ngân KnosPay.');
    }
    if (status === 'completed' && actorRole === 'buyer' && !isOrderBuyer) {
      throw new Error('Chỉ người mua của đơn hàng này mới có quyền xác nhận hoàn tất.');
    }
    if (status === 'cancelled' && actorRole === 'buyer' && ord.paymentMode === 'knospay_escrow' && ord.status !== 'awaiting_payment') {
      throw new Error('Đơn KnosPay đã nộp tiền không thể tự hủy — vui lòng mở yêu cầu KnosPay đối chiếu.');
    }
    if (status === 'disputed' && !String(disputeReason || '').trim()) {
      throw new Error('Vui lòng nhập lý do khiếu nại để KnosPay đối chiếu.');
    }
    const prevStatus = ord.status;
    const now = new Date().toISOString();
    ord.status = status;
    ord.updatedAt = now;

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
        const found = db.listings.find((l) => l.id === bought.id);
        if (found) found.sold = (found.sold || 0) + (Number(bought.qty) || 1);
      }
      ord.soldCounted = true;
    }

    if (status === 'cancelled' && !ord.stockRestored) {
      for (const bought of ord.items || []) {
        const found = db.listings.find((l) => l.id === bought.id);
        if (found && found.type === '2hand') {
          found.stock = (typeof found.stock === 'number' ? found.stock : 0) + (Number(bought.qty) || 1);
        }
      }
      ord.stockRestored = true;
    }

    ord.statusHistory.push({
      status,
      actorRole,
      at: now,
      note:
        status === 'disputed'
          ? String(disputeReason).trim()
          : (ord.resolutionNote && prevStatus === 'disputed' ? ord.resolutionNote : '')
    });
    writeStaticDb(db);
    return ord;
  }
}

export async function fetchMessages(listingId = '') {
  try {
    const q = listingId ? `?listingId=${encodeURIComponent(listingId)}` : '';
    const data = await requestJson(`/api/messages${q}`);
    return data.messages || [];
  } catch {
    const list = (await readStaticDb()).messages;
    return listingId ? list.filter((m) => m.listingId === listingId) : list;
  }
}

export async function sendMessage(payload, userId = '') {
  try {
    const data = await requestJson('/api/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { 'x-user-id': userId } : {})
      },
      body: JSON.stringify(payload)
    });
    return data.message;
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const { listingId, listingTitle = '', senderRole = 'buyer', senderName = 'Thành viên UniCo', text = '' } = payload || {};
    if (!listingId || !String(text).trim()) {
      throw new Error('Vui lòng nhập nội dung tin nhắn.');
    }
    const db = await readStaticDb();
    const listing = db.listings.find((l) => l.id === listingId);
    const msg = {
      id: `msg-${Date.now()}`,
      listingId,
      listingTitle: listingTitle || listing?.title || 'Tin đăng UniCo',
      senderRole: senderRole === 'seller' ? 'seller' : 'buyer',
      senderName: String(senderName || 'Thành viên UniCo').trim(),
      text: String(text).trim(),
      createdAt: new Date().toISOString()
    };
    db.messages.push(msg);
    writeStaticDb(db);
    return msg;
  }
}

export async function fetchReviews(listingId = '') {
  try {
    const q = listingId ? `?listingId=${encodeURIComponent(listingId)}` : '';
    const data = await requestJson(`/api/reviews${q}`);
    return data.reviews || [];
  } catch {
    const list = (await readStaticDb()).reviews;
    return listingId ? list.filter((r) => r.listingId === listingId) : list;
  }
}

export async function createReview(payload, actorId = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (actorId) headers['x-user-id'] = actorId;
  try {
    const data = await requestJson('/api/reviews', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    return data.review;
  } catch (err) {
    if (!isNetworkFallbackError(err)) throw err;
    const { listingId, orderId = '', reviewerName = 'Học sinh / Sinh viên', reviewerSchool = '', rating = 5, comment = '' } = payload || {};
    if (!listingId || !String(comment).trim()) {
      throw new Error('Vui lòng chọn số sao và nhập nhận xét.');
    }
    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const db = await readStaticDb();
    const order = orderId ? db.orders.find((o) => o.id === orderId) : null;
    if (order) {
      if (order.status !== 'completed') {
        throw new Error('Chỉ có thể đánh giá sau khi đơn hàng đã hoàn tất.');
      }
      const orderItemIds = (order.items || []).map((i) => i.id);
      const reviewedIds = Array.isArray(order.reviewedItemIds) ? order.reviewedItemIds : [];
      if (reviewedIds.includes(listingId)) {
        throw new Error('Bạn đã đánh giá sản phẩm/dịch vụ này trong đơn hàng.');
      }
      order.reviewedItemIds = [...reviewedIds, listingId];
      order.reviewed = orderItemIds.length > 0 && orderItemIds.every((id) => order.reviewedItemIds.includes(id));
    }
    const review = {
      id: `rev-${Date.now()}`,
      listingId,
      orderId,
      reviewerName: String(reviewerName).trim(),
      reviewerSchool: String(reviewerSchool || 'Thành viên UniCo').trim(),
      rating: safeRating,
      comment: String(comment).trim(),
      usedKnosPay: order?.paymentMode === 'knospay_escrow',
      createdAt: new Date().toISOString()
    };
    db.reviews.unshift(review);
    writeStaticDb(db);
    return review;
  }
}
