import { KNOSPAY_FEE_RATE, UNVERIFIED_ORDER_LIMIT } from '../data/constants';

const AUTH_TOKEN_KEY = 'unico_auth_token_v1';
const API_SNAPSHOT_KEY = 'unico_api_snapshot_v1';
const API_OVERRIDE_KEY = 'unico_api_override_v1';
const LOCAL_API_BASE_URL = 'http://localhost:4000';
const OFFLINE_WRITE_ERROR =
  'Máy chủ UniCo đang khởi động hoặc mất kết nối. Vui lòng thử lại sau vài giây.';

let cachedSeedPromise = null;
async function cloneSeed() {
  if (!cachedSeedPromise) {
    cachedSeedPromise = import('../data/seedData').then((m) => m.SEED_DATA);
  }
  const seed = await cachedSeedPromise;
  return JSON.parse(JSON.stringify(seed));
}

const CLOUD_API_BASE_URL = String(import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
let localUnreachableThisSession = false;

function syncApiOverrideFromUrl() {
  if (typeof window === 'undefined') return;
  try {
    const urlObj = new URL(window.location.href);
    let apiParam = urlObj.searchParams.get('api');
    let changed = false;
    if (apiParam !== null) {
      urlObj.searchParams.delete('api');
      changed = true;
    }
    const rawHash = urlObj.hash || '';
    const hashQIdx = rawHash.indexOf('?');
    if (hashQIdx !== -1) {
      const hashPath = rawHash.slice(0, hashQIdx);
      const hashParams = new URLSearchParams(rawHash.slice(hashQIdx + 1));
      if (hashParams.has('api')) {
        apiParam = hashParams.get('api');
        hashParams.delete('api');
        const nextQs = hashParams.toString();
        urlObj.hash = nextQs ? `${hashPath}?${nextQs}` : hashPath;
        changed = true;
      }
    }
    if (apiParam !== null) {
      const clean = String(apiParam).trim().toLowerCase();
      if (clean === 'local' || clean === 'turbo') {
        localStorage.setItem(API_OVERRIDE_KEY, LOCAL_API_BASE_URL);
        localUnreachableThisSession = false;
      } else if (clean === 'cloud' || clean === 'render' || clean === 'default' || clean === 'off') {
        localStorage.removeItem(API_OVERRIDE_KEY);
        localUnreachableThisSession = false;
      } else if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean)) {
        localStorage.setItem(API_OVERRIDE_KEY, clean.replace(/\/+$/, ''));
        localUnreachableThisSession = false;
      }
    }
    if (changed && window.history?.replaceState) {
      window.history.replaceState(null, '', urlObj.toString());
    }
  } catch {
    // Bỏ qua nếu môi trường không hỗ trợ URL API
  }
}

syncApiOverrideFromUrl();

export function getLocalApiOverride() {
  if (localUnreachableThisSession) return '';
  try {
    return String(localStorage.getItem(API_OVERRIDE_KEY) || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function isLocalTurboEnabled() {
  return Boolean(getLocalApiOverride());
}

export function setLocalTurboMode(enabled) {
  try {
    if (enabled) {
      localStorage.setItem(API_OVERRIDE_KEY, LOCAL_API_BASE_URL);
      localUnreachableThisSession = false;
    } else {
      localStorage.removeItem(API_OVERRIDE_KEY);
      localUnreachableThisSession = false;
    }
  } catch {
    // ignore
  }
}

export function getActiveApiBaseUrl() {
  return getLocalApiOverride() || CLOUD_API_BASE_URL;
}

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, String(token));
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Bỏ qua lỗi lưu trữ trình duyệt
  }
}

export function clearAuthToken() {
  setAuthToken('');
}

function resolveApiUrl(url, explicitBase) {
  const base = explicitBase !== undefined ? explicitBase : getActiveApiBaseUrl();
  if (!base || typeof url !== 'string' || !url.startsWith('/')) return url;
  return `${base}${url}`;
}

export function normalizeAssetUrl(url) {
  const base = getActiveApiBaseUrl();
  if (typeof url === 'string' && url.startsWith('/uploads/')) {
    return base ? `${base}${url}` : url;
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
      ? ord.items.map((it) =>
          it && typeof it === 'object' ? { ...it, image: normalizeAssetUrl(it.image) } : it
        )
      : []
  };
}

function enrichListings(listings, reviews) {
  const statsByListing = new Map();
  for (const r of reviews || []) {
    const lid = r.listingId;
    const cur = statsByListing.get(lid) || { count: 0, sum: 0 };
    cur.count += 1;
    cur.sum += Number(r.rating || 5);
    statsByListing.set(lid, cur);
  }
  return (listings || []).map((item) => {
    const stat = statsByListing.get(item.id);
    const reviewCount = stat ? stat.count : 0;
    const avgRating = reviewCount ? Number((stat.sum / reviewCount).toFixed(1)) : 0;
    return { ...normalizeListing(item), reviewCount, avgRating };
  });
}

function writeInstantSnapshot(patch) {
  try {
    const raw = localStorage.getItem(API_SNAPSHOT_KEY);
    const cur = raw ? JSON.parse(raw) : {};
    localStorage.setItem(
      API_SNAPSHOT_KEY,
      JSON.stringify({
        listings: patch.listings ?? cur.listings ?? [],
        reviews: patch.reviews ?? cur.reviews ?? [],
        savedAt: Date.now()
      })
    );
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
          reviews: Array.isArray(snap.reviews) ? snap.reviews : []
        };
      }
    }
  } catch {
    // Fallback về seed chỉ để hiển thị nhanh trong lúc đợi máy chủ tỉnh
  }
  const seed = await cloneSeed();
  return {
    listings: enrichListings(seed.listings, seed.reviews),
    reviews: seed.reviews || []
  };
}

function isNetworkFallbackError(err) {
  return Boolean(err && err.isNetworkOrStatic);
}

function rethrowWriteError(err) {
  if (isNetworkFallbackError(err)) {
    const offlineErr = new Error(OFFLINE_WRITE_ERROR);
    offlineErr.isNetworkOrStatic = true;
    throw offlineErr;
  }
  throw err;
}

const TRANSIENT_WAKEUP_STATUSES = new Set([502, 503, 504, 520, 521, 522, 524]);
const COLD_START_RETRY_DELAYS = [1500, 3000, 4500, 6000, 8000];
const COLD_START_TIMEOUTS = [12000, 15000, 18000, 20000, 20000, 20000];

let backendReady = false;
let inflightWakeupPromise = null;

export function hasRemoteApi() {
  return Boolean(getActiveApiBaseUrl());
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
  const usingLocal = isLocalTurboEnabled() && !config._forceCloud;
  const activeBase = config._forceCloud ? CLOUD_API_BASE_URL : getActiveApiBaseUrl();
  const targetUrl = resolveApiUrl(url, activeBase);
  const method = String(options.method || 'GET').toUpperCase();
  const isHealthCheck = url.startsWith('/api/health');
  const isReadOrHealth = method === 'GET' || isHealthCheck;
  const canRetryWakeup = !usingLocal && Boolean(activeBase) && (isReadOrHealth || config.allowRetry);
  const maxAttempts = usingLocal ? 1 : canRetryWakeup ? config.maxAttempts || (isHealthCheck ? 6 : 5) : 1;

  const token = getAuthToken();
  const headers = { ...(options.headers || {}) };
  if (token && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  const fetchOptions = { ...options, headers };

  if (!usingLocal && !isHealthCheck && Boolean(activeBase) && !backendReady && inflightWakeupPromise && isReadOrHealth) {
    try {
      await inflightWakeupPromise;
    } catch {
      // Tiếp tục gọi trực tiếp
    }
  }

  let res = null;
  let lastErr = null;
  let lastJson = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    lastJson = null;
    try {
      const timeoutMs = usingLocal ? 2500 : COLD_START_TIMEOUTS[attempt] || 18000;
      res = await fetchWithTimeout(targetUrl, fetchOptions, timeoutMs);
      if (TRANSIENT_WAKEUP_STATUSES.has(res.status)) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          lastJson = await res.clone().json().catch(() => null);
          if (lastJson?.permissionDenied) break;
        }
        if (canRetryWakeup && attempt < maxAttempts - 1) {
          await sleep(COLD_START_RETRY_DELAYS[attempt] || 4000);
          continue;
        }
      }
      break;
    } catch (err) {
      lastErr = err;
      if (usingLocal && CLOUD_API_BASE_URL) {
        localUnreachableThisSession = true;
        return requestJson(url, options, { ...config, _forceCloud: true });
      }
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
    const wakeupErr = new Error(
      TRANSIENT_WAKEUP_STATUSES.has(res.status)
        ? `Máy chủ Render đang khởi động (${res.status}).`
        : 'Không kết nối được tới máy chủ API.'
    );
    wakeupErr.isNetworkOrStatic = true;
    throw wakeupErr;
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
        knosPayFeeRate: Number(data.knosPayFeeRate) || KNOSPAY_FEE_RATE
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
        knosPayFeeRate: KNOSPAY_FEE_RATE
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

export async function registerAccount({ name, role, school, contact, password }) {
  try {
    const data = await requestJson(
      '/api/auth/register',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, role, school, contact, password })
      },
      { allowRetry: true, maxAttempts: 2 }
    );
    if (data.token) setAuthToken(data.token);
    return data;
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function loginAccount({ contact, password }) {
  try {
    const data = await requestJson(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contact, password })
      },
      { allowRetry: true, maxAttempts: 2 }
    );
    if (data.token) setAuthToken(data.token);
    return data;
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function fetchCurrentUser() {
  const token = getAuthToken();
  if (!token) return null;
  const data = await requestJson('/api/auth/me', {}, { maxAttempts: 2 });
  return data.user || null;
}

export async function updateMyProfile({ name, role, school }) {
  try {
    const data = await requestJson('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, role, school })
    });
    if (data.token) setAuthToken(data.token);
    return data;
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function changeMyPassword({ currentPassword, newPassword }) {
  try {
    const data = await requestJson('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    });
    if (data.token) setAuthToken(data.token);
    return data;
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function fetchAdminUsers() {
  try {
    const data = await requestJson('/api/admin/users', {}, { maxAttempts: 2 });
    return Array.isArray(data.users) ? data.users : [];
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function adminSetUserVerification(userId, { verified, verifiedMethod }) {
  try {
    const data = await requestJson(`/api/admin/users/${encodeURIComponent(userId)}/verify`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verified, verifiedMethod })
    });
    return data.user;
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function fetchBootstrap() {
  try {
    const data = await requestJson('/api/bootstrap', {}, { maxAttempts: 2 });
    const listings = (data.listings || []).map(normalizeListing);
    const orders = (data.orders || []).map(normalizeOrder);
    const messages = Array.isArray(data.messages) ? data.messages : [];
    const reviews = Array.isArray(data.reviews) ? data.reviews : [];
    writeInstantSnapshot({ listings, reviews });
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
    if ((!type || type === 'all') && (!category || category === 'all') && (!school || school === 'all') && !q) {
      writeInstantSnapshot({ listings: items });
    }
    return { items, online: true };
  } catch {
    const snap = await readInstantSnapshot();
    let items = [...(snap.listings || [])];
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
      items = items.filter(
        (item) =>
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

    return { items, online: false };
  }
}

export async function createListing(payload) {
  const formData = new FormData();
  Object.entries(payload || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (key === 'imageFiles' && Array.isArray(value)) {
      value.slice(0, 4).forEach((file) => {
        if (file) formData.append('imageFiles', file);
      });
    } else if (key === 'details' && typeof value === 'object') {
      formData.append('details', JSON.stringify(value));
    } else {
      formData.append(key, value);
    }
  });
  try {
    const data = await requestJson('/api/listings', {
      method: 'POST',
      body: formData
    });
    return normalizeListing(data.item);
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function updateListing(id, payload) {
  try {
    const hasFiles = Boolean(payload?.imageFile) || (Array.isArray(payload?.imageFiles) && payload.imageFiles.length > 0);
    if (hasFiles) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        if (value === undefined || value === null || (value === '' && key !== 'oldPrice')) return;
        if (key === 'imageFiles' && Array.isArray(value)) {
          value.slice(0, 4).forEach((file) => {
            if (file) formData.append('imageFiles', file);
          });
        } else if (key === 'existingImages' && Array.isArray(value)) {
          formData.append('existingImages', JSON.stringify(value));
        } else if (key === 'details' && typeof value === 'object') {
          formData.append('details', JSON.stringify(value));
        } else {
          formData.append(key, value);
        }
      });
      const data = await requestJson(`/api/listings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: formData
      });
      return normalizeListing(data.item);
    }
    const { imageFile: _ignored, imageFiles: _ignoredFiles, ...jsonPayload } = payload || {};
    const data = await requestJson(`/api/listings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jsonPayload)
    });
    return normalizeListing(data.item);
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function deleteListing(id) {
  try {
    return await requestJson(`/api/listings/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function verifyStudentAccount({ name, role, school, contact, faceMatched, faceSimilarity = null, studentCardFile }) {
  const formData = new FormData();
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
    return await requestJson('/api/auth/verify-student', {
      method: 'POST',
      body: formData
    });
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function sendEduOtp({ email }) {
  try {
    return await requestJson('/api/auth/edu-otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function verifyEduOtp({ email, code, name, role, school }) {
  try {
    const data = await requestJson('/api/auth/edu-otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, name, role, school })
    });
    if (data?.token) setAuthToken(data.token);
    return data;
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function fetchOrders() {
  if (!getAuthToken()) return [];
  try {
    const data = await requestJson('/api/orders');
    return (data.orders || []).map(normalizeOrder);
  } catch {
    return [];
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
    rethrowWriteError(err);
  }
}

export async function confirmOrderPayment(orderId) {
  try {
    const data = await requestJson(`/api/orders/${encodeURIComponent(orderId)}/confirm-payment`, {
      method: 'POST'
    });
    return normalizeOrder(data.order);
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function updateOrderStatus(orderId, status, options = {}) {
  const opts = typeof options === 'string' ? { disputeReason: options } : options || {};
  const { disputeReason = '', actorRole = 'buyer', resolutionNote = '' } = opts;
  try {
    const data = await requestJson(`/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, disputeReason, actorRole, resolutionNote })
    });
    return normalizeOrder(data.order);
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function fetchMessages(listingId = '') {
  if (!getAuthToken()) return [];
  try {
    const q = listingId ? `?listingId=${encodeURIComponent(listingId)}` : '';
    const data = await requestJson(`/api/messages${q}`);
    return data.messages || [];
  } catch {
    return [];
  }
}

export async function sendMessage(payload) {
  try {
    const data = await requestJson('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return data.message;
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function fetchReviews(listingId = '') {
  try {
    const q = listingId ? `?listingId=${encodeURIComponent(listingId)}` : '';
    const data = await requestJson(`/api/reviews${q}`);
    return data.reviews || [];
  } catch {
    const snap = await readInstantSnapshot();
    const list = snap.reviews || [];
    return listingId ? list.filter((r) => r.listingId === listingId) : list;
  }
}

export async function createReview(payload) {
  try {
    const data = await requestJson('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return data.review;
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function sendPasswordResetOtp(contact) {
  try {
    return await requestJson('/api/auth/forgot-password/send', {
      method: 'POST',
      body: JSON.stringify({ contact })
    });
  } catch (err) {
    rethrowWriteError(err);
  }
}

export async function resetPasswordWithOtp({ contact, code, newPassword }) {
  try {
    return await requestJson('/api/auth/forgot-password/reset', {
      method: 'POST',
      body: JSON.stringify({ contact, code, newPassword })
    });
  } catch (err) {
    rethrowWriteError(err);
  }
}
