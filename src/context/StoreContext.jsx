import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import useViewport from '../hooks/useViewport';
import {
  changeMyPassword,
  checkBackendHealth,
  clearAuthToken,
  confirmOrderPayment,
  createListing,
  createOrder,
  createReview,
  deleteListing,
  fetchBootstrap,
  fetchCurrentUser,
  fetchListings,
  fetchMessages,
  fetchOrders,
  fetchReviews,
  getAuthToken,
  loginAccount,
  readInstantSnapshot,
  registerAccount,
  sendEduOtp,
  sendMessage,
  updateListing,
  updateMyProfile,
  updateOrderStatus,
  verifyEduOtp,
  verifyStudentAccount
} from '../services/api';

const StoreContext = createContext(null);

const READ_THREADS_KEY = 'unico_read_threads_v1';

export function makeMessageThreadKey(listingId, buyerId = '') {
  const lid = String(listingId || 'general').trim() || 'general';
  const bid = String(buyerId || '').trim();
  return bid ? `${lid}::${bid}` : lid;
}

function resolveMessageBuyerKey(msg, listingSellerId = null) {
  if (msg?.buyerId) return String(msg.buyerId).trim();
  if (msg?.senderRole === 'buyer' && msg?.senderId) return String(msg.senderId).trim();
  if (msg?.senderId && listingSellerId && msg.senderId !== listingSellerId) {
    return String(msg.senderId).trim();
  }
  return '';
}
const RECENTLY_VIEWED_KEY = 'unico_recently_viewed_v1';
const DISMISSED_NOTIFS_KEY = 'unico_dismissed_notifs_v1';

function safeStorageGet(key, fallback = null) {
  try {
    const val = localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Bỏ qua nếu bộ nhớ trình duyệt đầy hoặc chế độ ẩn danh chặn lưu trữ
  }
}

function safeStorageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Bỏ qua lỗi lưu trữ
  }
}

export function StoreProvider({ children }) {
  const viewport = useViewport();
  const [theme, setTheme] = useState(() => safeStorageGet('unico_theme', 'light'));
  const [workspaceMode, setWorkspaceMode] = useState('buyer');
  const [adminMode, setAdminModeState] = useState(() => safeStorageGet('unico_admin_mode', 'user'));
  const [backendStatus, setBackendStatus] = useState('connecting');
  const backendOnline = backendStatus === 'online';
  const [unverifiedOrderLimit, setUnverifiedOrderLimit] = useState(200000);
  const [knosPayFeeRate, setKnosPayFeeRate] = useState(0.05);

  const [allListings, setAllListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    type: 'all',
    category: 'all',
    school: 'all',
    q: '',
    sort: 'newest'
  });

  const [user, setUser] = useState(() => {
    if (!getAuthToken()) {
      safeStorageRemove('unico_user');
      return null;
    }
    try {
      return JSON.parse(safeStorageGet('unico_user', 'null') || 'null');
    } catch {
      return null;
    }
  });

  const [favoriteIdsByUser, setFavoriteIdsByUser] = useState(() => {
    try {
      const savedMap = JSON.parse(safeStorageGet('unico_favorites_by_user_v1', 'null') || 'null');
      if (savedMap && typeof savedMap === 'object') {
        return savedMap;
      }
      return {};
    } catch {
      return {};
    }
  });

  const isAuthenticated = Boolean(user && user.id && user.id !== 'guest' && getAuthToken());
  const activeFavKey = isAuthenticated ? user.id : null;
  const favoriteIds = useMemo(
    () => (activeFavKey && Array.isArray(favoriteIdsByUser[activeFavKey]) ? favoriteIdsByUser[activeFavKey] : []),
    [favoriteIdsByUser, activeFavKey]
  );

  const setFavoriteIds = useCallback(
    (updater) => {
      if (!activeFavKey) return;
      setFavoriteIdsByUser((prev) => {
        const cur = Array.isArray(prev[activeFavKey]) ? prev[activeFavKey] : [];
        const next = typeof updater === 'function' ? updater(cur) : updater;
        return { ...prev, [activeFavKey]: next };
      });
    },
    [activeFavKey]
  );

  const [readThreadsByUser, setReadThreadsByUser] = useState(() => {
    try {
      const saved = JSON.parse(safeStorageGet(READ_THREADS_KEY, '{}') || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  });

  const hasLoadedListingsRef = useRef(false);
  const listingsReqIdRef = useRef(0);
  const favoriteIdsRef = useRef(favoriteIds);
  favoriteIdsRef.current = favoriteIds;

  const currentUserKey = user?.id || 'guest';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    safeStorageSet('unico_theme', theme);
  }, [theme]);

  useEffect(() => {
    safeStorageSet('unico_favorites', JSON.stringify(favoriteIds));
    safeStorageSet('unico_favorites_by_user_v1', JSON.stringify(favoriteIdsByUser));
  }, [favoriteIds, favoriteIdsByUser]);

  useEffect(() => {
    if (user && getAuthToken()) safeStorageSet('unico_user', JSON.stringify(user));
    else safeStorageRemove('unico_user');
  }, [user]);

  useEffect(() => {
    safeStorageSet(READ_THREADS_KEY, JSON.stringify(readThreadsByUser));
  }, [readThreadsByUser]);

  const listings = useMemo(() => {
    const activeType = filters?.type === 'favorites' ? 'all' : filters?.type || 'all';
    const activeCat = filters?.category || 'all';
    const activeSchool = filters?.school || 'all';
    const normalizeSearch = (str) =>
      String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .trim();
    const q = normalizeSearch(filters?.q);
    const sort = filters?.sort || 'newest';

    let items = allListings;
    if (activeType !== 'all') {
      items = items.filter((item) => item.type === activeType);
    }
    if (activeCat !== 'all') {
      items = items.filter((item) => item.category === activeCat);
    }
    if (activeSchool !== 'all') {
      items = items.filter((item) => item.school === activeSchool);
    }
    if (q) {
      items = items.filter(
        (item) =>
          normalizeSearch(item.title).includes(q) ||
          normalizeSearch(item.category).includes(q) ||
          normalizeSearch(item.school).includes(q) ||
          normalizeSearch(item.sellerName).includes(q) ||
          normalizeSearch(item.description).includes(q)
      );
    }
    const sorted = [...items];
    if (sort === 'price-asc' || sort === 'price_asc') {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sort === 'price-desc' || sort === 'price_desc') {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sort === 'popular') {
      sorted.sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0));
    } else {
      sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    return sorted;
  }, [allListings, filters?.type, filters?.category, filters?.school, filters?.q, filters?.sort]);

  async function refreshListings() {
    const reqId = ++listingsReqIdRef.current;
    if (!hasLoadedListingsRef.current) {
      setLoading(true);
    }
    const allRes = await fetchListings({ type: 'all', category: 'all', school: 'all', q: '', sort: 'newest' });
    if (reqId !== listingsReqIdRef.current) return;

    setAllListings(allRes.items);
    if (allRes.items.length > 0) {
      const validIds = new Set(allRes.items.map((x) => x.id));
      setFavoriteIds((prev) => {
        const cleaned = prev.filter((id) => validIds.has(id));
        return cleaned.length === prev.length ? prev : cleaned;
      });
    }
    setBackendStatus(allRes.online ? 'online' : 'offline');
    hasLoadedListingsRef.current = true;
    setLoading(false);
  }

  async function refreshOrders() {
    const list = await fetchOrders();
    setOrders(list);
  }

  async function refreshMessages() {
    const list = await fetchMessages();
    setMessages(list);
  }

  async function refreshReviews() {
    const list = await fetchReviews();
    setReviews(list);
  }

  function applyBootstrapPayload(boot) {
    if (!boot) return;
    setAllListings(boot.listings);
    if (boot.listings.length > 0) {
      const validIds = new Set(boot.listings.map((x) => x.id));
      setFavoriteIds((prev) => {
        const cleaned = prev.filter((id) => validIds.has(id));
        return cleaned.length === prev.length ? prev : cleaned;
      });
    }
    setOrders(boot.orders);
    setMessages(boot.messages);
    setReviews(boot.reviews);
    setBackendStatus(boot.online ? 'online' : 'offline');
    hasLoadedListingsRef.current = true;
    setLoading(false);
  }

  async function refreshAll() {
    const boot = await fetchBootstrap();
    if (boot?.online) {
      applyBootstrapPayload(boot);
      return;
    }
    await Promise.all([refreshListings(), refreshOrders(), refreshMessages(), refreshReviews()]);
  }

  useEffect(() => {
    let cancelled = false;
    let recoveryTimer = null;

    async function verifySession() {
      if (!getAuthToken()) return;
      try {
        const freshUser = await fetchCurrentUser();
        if (!cancelled && freshUser) {
          setUser(freshUser);
        }
      } catch (err) {
        if (!cancelled && err?.status === 401) {
          clearAuthToken();
          setUser(null);
          setOrders([]);
          setMessages([]);
        }
      }
    }

    async function initBackend() {
      try {
        const snap = await readInstantSnapshot();
        if (!cancelled && snap?.listings?.length) {
          setAllListings(snap.listings);
          if (snap.reviews?.length) setReviews(snap.reviews);
          hasLoadedListingsRef.current = true;
          setLoading(false);
        }
      } catch {
        // ignore
      }

      const info = await checkBackendHealth();
      if (cancelled) return;
      setUnverifiedOrderLimit(info.unverifiedOrderLimit);
      setKnosPayFeeRate(info.knosPayFeeRate);

      if (info.ok) {
        setBackendStatus('online');
        await verifySession();
        if (cancelled) return;
        const boot = await fetchBootstrap();
        if (cancelled) return;
        if (boot?.online) {
          applyBootstrapPayload(boot);
          return;
        }
        await Promise.all([refreshListings(), refreshOrders(), refreshMessages(), refreshReviews()]);
        return;
      }

      if (info.isWakeup && !info.permissionDenied) {
        setBackendStatus((prev) => (prev === 'online' ? 'online' : 'waking'));
        await refreshReviews();
        let attempts = 0;
        const pollWakeup = async () => {
          if (cancelled) return;
          attempts += 1;
          const retryInfo = await checkBackendHealth({ quick: true });
          if (cancelled) return;
          if (retryInfo.ok) {
            setUnverifiedOrderLimit(retryInfo.unverifiedOrderLimit);
            setKnosPayFeeRate(retryInfo.knosPayFeeRate);
            setBackendStatus('online');
            await verifySession();
            if (cancelled) return;
            await refreshAll();
            return;
          }
          if (attempts >= 12) {
            setBackendStatus('offline');
            return;
          }
          recoveryTimer = setTimeout(pollWakeup, 4000);
        };
        recoveryTimer = setTimeout(pollWakeup, 4000);
        return;
      }

      setBackendStatus((prev) => (prev === 'online' ? 'online' : 'offline'));
      await refreshReviews();
    }

    initBackend();
    return () => {
      cancelled = true;
      if (recoveryTimer) clearTimeout(recoveryTimer);
    };
  }, []);

  const retryBackendConnection = useCallback(async () => {
    setBackendStatus('connecting');
    const info = await checkBackendHealth({ quick: true });
    if (info.ok) {
      setUnverifiedOrderLimit(info.unverifiedOrderLimit);
      setKnosPayFeeRate(info.knosPayFeeRate);
      setBackendStatus('online');
      if (getAuthToken()) {
        try {
          const serverUser = await fetchCurrentUser();
          if (serverUser) setUser(serverUser);
        } catch (err) {
          if (err?.status === 401) {
            clearAuthToken();
            setUser(null);
          }
        }
      }
      await refreshAll();
      return true;
    }
    setBackendStatus(info.isWakeup && !info.permissionDenied ? 'waking' : 'offline');
    return false;
  }, []);

  useEffect(() => {
    if (!isAuthenticated && filters.type === 'favorites') {
      setFilters((prev) => ({ ...prev, type: 'all' }));
    }
  }, [isAuthenticated, filters.type]);

  function toggleFavorite(item) {
    if (!isAuthenticated) {
      return {
        ok: false,
        liked: false,
        requiresAuth: true,
        message: 'Vui lòng đăng nhập để tim và lưu sản phẩm.'
      };
    }
    const id = typeof item === 'string' ? item : item?.id;
    if (!id) return { ok: false, liked: false, message: '' };

    const current = favoriteIdsRef.current;
    const exists = current.includes(id);
    const next = exists ? current.filter((x) => x !== id) : [id, ...current];
    favoriteIdsRef.current = next;
    setFavoriteIds(next);

    return {
      ok: true,
      liked: !exists,
      message: !exists ? 'Đã thêm vào danh sách yêu thích!' : 'Đã bỏ tim sản phẩm.'
    };
  }

  function removeFavorite(id) {
    if (!isAuthenticated) return;
    setFavoriteIds((prev) => prev.filter((x) => x !== id));
  }

  function clearFavorites() {
    if (!isAuthenticated) return;
    setFavoriteIds([]);
  }

  const isAdminAccount = Boolean(user?.isAdmin);
  const isAdminModeActive = isAdminAccount && adminMode === 'admin';

  const setAdminMode = useCallback((nextMode) => {
    const resolved = nextMode === 'admin' ? 'admin' : 'user';
    setAdminModeState(resolved);
    safeStorageSet('unico_admin_mode', resolved);
  }, []);

  useEffect(() => {
    if (!isAdminAccount && adminMode === 'admin') {
      setAdminMode('user');
    }
  }, [isAdminAccount, adminMode, setAdminMode]);

  async function handleRegisterAccount({ name, role, school, contact, password }) {
    const cleanName = String(name || '').trim();
    const cleanSchool = String(school || '').trim();
    const cleanContact = String(contact || '').trim();
    const rawPassword = String(password || '');
    if (!cleanName || !cleanSchool || !cleanContact) {
      throw new Error('Vui lòng nhập đầy đủ Họ tên, Trường/Cơ sở và Email hoặc SĐT.');
    }
    if (rawPassword.length < 6) {
      throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
    }
    const res = await registerAccount({
      name: cleanName,
      role: String(role || 'Học sinh THPT').trim(),
      school: cleanSchool,
      contact: cleanContact,
      password: rawPassword
    });
    setUser(res.user);
    setAdminMode('user');
    setBackendStatus('online');
    await Promise.all([refreshOrders(), refreshMessages()]);
    return res;
  }

  async function handleLoginAccount({ contact, password }) {
    const cleanContact = String(contact || '').trim();
    const rawPassword = String(password || '');
    if (!cleanContact || !rawPassword) {
      throw new Error('Vui lòng nhập Email / SĐT và mật khẩu.');
    }
    const res = await loginAccount({ contact: cleanContact, password: rawPassword });
    setUser(res.user);
    if (!res.user?.isAdmin) {
      setAdminMode('user');
    }
    setBackendStatus('online');
    await Promise.all([refreshOrders(), refreshMessages()]);
    return res;
  }

  const logoutUser = useCallback(() => {
    clearAuthToken();
    setUser(null);
    setOrders([]);
    setMessages([]);
    setAdminMode('user');
  }, [setAdminMode]);

  async function handleCreateListing(payload) {
    if (!user?.verified) {
      throw new Error('Chỉ tài khoản đã xác thực HSSV mới được đăng bán. Vui lòng xác thực trước!');
    }
    const title = String(payload.title || '').trim();
    const price = Number(payload.price || 0);
    const school = String(payload.school || user?.school || '').trim();
    if (!title) throw new Error('Vui lòng nhập tên sản phẩm hoặc dịch vụ.');
    if (!Number.isFinite(price) || price <= 0) throw new Error('Giá bán phải lớn hơn 0đ.');
    if (!school) throw new Error('Vui lòng nhập tên trường HSSV.');

    const created = await createListing({
      ...payload,
      title,
      price,
      school,
      sellerName: payload.sellerName || user?.name || user?.school || 'Thành viên UniCo'
    });
    if (created?.id) {
      setAllListings((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    } else {
      await refreshListings();
    }
    return created;
  }

  async function handleUpdateListing(id, payload) {
    if (!user?.verified && !user?.isAdmin) {
      throw new Error('Bạn cần xác thực HSSV để chỉnh sửa tin đăng.');
    }
    const updated = await updateListing(id, payload);
    if (updated?.id) {
      setAllListings((prev) => prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
    } else {
      await refreshListings();
    }
    return updated;
  }

  async function handleDeleteListing(id) {
    if (!user?.verified && !user?.isAdmin) {
      throw new Error('Bạn cần xác thực HSSV để xóa tin đăng.');
    }
    const snapshot = allListings;
    setAllListings((prev) => prev.filter((item) => item.id !== id));
    try {
      await deleteListing(id);
    } catch (err) {
      setAllListings(snapshot);
      throw err;
    }
  }

  async function handleVerifyStudent(payload) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập tài khoản trước khi xác thực HSSV.');
    }
    const school = String(payload.school || '').trim();
    const contact = String(payload.contact || '').trim();
    if (!school || !contact) {
      throw new Error('Vui lòng nhập tên trường và email .edu hoặc SĐT/liên hệ.');
    }
    const res = await verifyStudentAccount({ ...payload, school, contact });
    if (res?.user) setUser(res.user);
    return res;
  }

  async function handleSendEduOtp({ email }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập tài khoản trước khi gửi mã OTP.');
    }
    return await sendEduOtp({ email });
  }

  async function handleVerifyEduOtp({ email, code, name, role, school }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập tài khoản trước khi xác thực OTP.');
    }
    const res = await verifyEduOtp({ email, code, name, role, school });
    if (res?.user) setUser(res.user);
    return res;
  }

  async function handleCheckoutOrder({ items = [], paymentMode, paymentMethod, pickupNote, orderRequirement, desiredDeadline }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập tài khoản để đặt mua sản phẩm.');
    }
    const orderItems = Array.isArray(items) ? items : [];
    if (orderItems.length === 0) {
      throw new Error('Chưa có sản phẩm nào được chọn để đặt đơn.');
    }
    if (orderItems.some((i) => i.sellerId && i.sellerId === user.id)) {
      throw new Error('Bạn không thể tự đặt mua tin đăng của chính mình.');
    }
    const subtotal = orderItems.reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.qty) || 1), 0);
    if (!user?.verified && subtotal > unverifiedOrderLimit) {
      throw new Error(
        `Tài khoản chưa xác thực chỉ được mua đơn giá trị thấp <= ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫. Vui lòng xác thực HSSV để tiếp tục.`
      );
    }
    const createdOrder = await createOrder({
      items: orderItems,
      paymentMode,
      paymentMethod,
      pickupNote,
      orderRequirement,
      desiredDeadline
    });
    const createdList = Array.isArray(createdOrder?.orders)
      ? createdOrder.orders
      : createdOrder?.id
        ? [createdOrder]
        : [];
    if (createdList.length > 0) {
      const createdIds = new Set(createdList.map((o) => o.id));
      setOrders((prev) => [...createdList, ...prev.filter((o) => !createdIds.has(o.id))]);
      refreshListings().catch(() => {});
    } else {
      await Promise.all([refreshOrders(), refreshListings()]);
    }
    return createdOrder;
  }

  async function handleConfirmPayment(orderId) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để xác nhận thanh toán.');
    }
    const updated = await confirmOrderPayment(orderId);
    if (updated?.id) {
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)));
    } else {
      await refreshOrders();
    }
    return updated;
  }

  async function handleUpdateOrderStatus(orderId, status, options = {}) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để thao tác trên đơn hàng.');
    }
    const opts = typeof options === 'string' ? { disputeReason: options } : options || {};
    const updated = await updateOrderStatus(orderId, status, opts);
    if (updated?.id) {
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)));
      if (status === 'cancelled' || status === 'completed') {
        refreshListings().catch(() => {});
      }
    } else {
      await Promise.all([refreshOrders(), refreshListings()]);
    }
    return updated;
  }

  const markThreadAsRead = useCallback(
    (listingId, timestampMs) => {
      if (!listingId) return;
      const ts = Number.isFinite(timestampMs) ? timestampMs : Date.now();
      setReadThreadsByUser((prev) => {
        const userMap = prev[currentUserKey] || {};
        const prevTs = Number(userMap[listingId] || 0);
        if (prevTs >= ts) return prev;
        return {
          ...prev,
          [currentUserKey]: {
            ...userMap,
            [listingId]: ts
          }
        };
      });
    },
    [currentUserKey]
  );

  const myMessages = useMemo(() => {
    if (!isAuthenticated || !user) return [];
    const listingSellerMap = new Map(allListings.map((item) => [item.id, item.sellerId]));
    const currentUserNameLower = String(user?.name || '').trim().toLowerCase();
    const myThreadKeys = new Set();

    for (const msg of messages) {
      const lid = msg.listingId || 'general';
      const sellerId = listingSellerMap.get(lid) || msg.sellerId || '';
      const buyerKey = resolveMessageBuyerKey(msg, sellerId);
      const threadKey = makeMessageThreadKey(lid, buyerKey);
      if (myThreadKeys.has(threadKey)) continue;
      if (
        user.id &&
        (sellerId === user.id || msg.senderId === user.id || msg.buyerId === user.id || msg.sellerId === user.id)
      ) {
        myThreadKeys.add(threadKey);
        continue;
      }
      if (
        !msg.senderId &&
        !msg.buyerId &&
        currentUserNameLower &&
        String(msg.senderName || '').trim().toLowerCase().startsWith(currentUserNameLower)
      ) {
        myThreadKeys.add(threadKey);
      }
    }

    return messages.filter((msg) => {
      const lid = msg.listingId || 'general';
      const sellerId = listingSellerMap.get(lid) || msg.sellerId || '';
      const buyerKey = resolveMessageBuyerKey(msg, sellerId);
      return myThreadKeys.has(makeMessageThreadKey(lid, buyerKey));
    });
  }, [messages, allListings, user, isAuthenticated]);

  const markAllThreadsAsRead = useCallback(() => {
    const now = Date.now();
    const listingSellerMap = new Map(allListings.map((item) => [item.id, item.sellerId]));
    const keys = new Set();
    for (const m of myMessages) {
      const lid = m.listingId || 'general';
      keys.add(lid);
      const buyerKey = resolveMessageBuyerKey(m, listingSellerMap.get(lid));
      keys.add(makeMessageThreadKey(lid, buyerKey));
    }
    if (keys.size === 0) return;
    setReadThreadsByUser((prev) => {
      const userMap = { ...(prev[currentUserKey] || {}) };
      for (const key of keys) {
        userMap[key] = Math.max(Number(userMap[key] || 0), now);
      }
      return {
        ...prev,
        [currentUserKey]: userMap
      };
    });
  }, [currentUserKey, myMessages, allListings]);

  async function handleSendMessage({ listingId, listingTitle, text, buyerId }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để nhắn tin với người bán.');
    }
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      throw new Error('Vui lòng nhập nội dung tin nhắn.');
    }
    const nowIso = new Date().toISOString();
    const tempId = `optimistic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const targetListing = allListings.find((item) => item.id === listingId);
    const isListingSeller = Boolean(targetListing?.sellerId && user?.id && targetListing.sellerId === user.id);
    const resolvedBuyerId = isListingSeller ? (buyerId || undefined) : user?.id;
    const threadKey = makeMessageThreadKey(listingId, resolvedBuyerId);
    const optimisticMsg = {
      id: tempId,
      listingId,
      listingTitle: listingTitle || targetListing?.title || 'Tin đăng UniCo',
      senderId: user?.id,
      buyerId: resolvedBuyerId,
      sellerId: targetListing?.sellerId,
      senderRole: isListingSeller ? 'seller' : 'buyer',
      senderName: user?.school ? `${user.name} (${user.school})` : user?.name || 'Thành viên UniCo',
      text: cleanText,
      createdAt: nowIso,
      _optimistic: true
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    markThreadAsRead(threadKey, Date.now());

    try {
      const msg = await sendMessage({
        listingId,
        listingTitle,
        text: cleanText,
        ...(resolvedBuyerId ? { buyerId: resolvedBuyerId } : {})
      });
      if (msg?.id) {
        setMessages((prev) => {
          const withoutDup = prev.filter((m) => m.id !== msg.id);
          return withoutDup.map((m) => (m.id === tempId ? msg : m));
        });
        const msgTime = msg?.createdAt ? new Date(msg.createdAt).getTime() : Date.now();
        const finalThreadKey = makeMessageThreadKey(listingId, msg.buyerId || resolvedBuyerId);
        markThreadAsRead(finalThreadKey, Math.max(Date.now(), Number.isFinite(msgTime) ? msgTime : Date.now()));
      } else {
        setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, _optimistic: false } : m)));
      }
      return msg;
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      throw err;
    }
  }

  async function handleCreateReview({ listingId, orderId, rating, comment }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để gửi đánh giá.');
    }
    const rev = await createReview({
      listingId,
      orderId,
      rating,
      comment
    });
    if (rev?.id) {
      setReviews((prev) => [rev, ...prev.filter((r) => r.id !== rev.id)]);
      refreshOrders().catch(() => {});
      refreshListings().catch(() => {});
    } else {
      await Promise.all([refreshReviews(), refreshOrders(), refreshListings()]);
    }
    return rev;
  }

  const { unreadByThread, unreadByListing } = useMemo(() => {
    if (!isAuthenticated || !user) return { unreadByThread: {}, unreadByListing: {} };
    const userReadMap = readThreadsByUser[currentUserKey] || {};
    const listingSellerMap = new Map(allListings.map((item) => [item.id, item.sellerId]));
    const currentUserNameLower = String(user?.name || '').trim().toLowerCase();

    const byThread = {};
    const byListing = {};
    for (const msg of myMessages) {
      const lid = msg.listingId || 'general';
      const sellerId = listingSellerMap.get(lid) || null;
      const buyerKey = resolveMessageBuyerKey(msg, sellerId);
      const threadKey = makeMessageThreadKey(lid, buyerKey);
      const msgTime = new Date(msg.createdAt || 0).getTime();
      const lastRead = Math.max(Number(userReadMap[threadKey] || 0), Number(userReadMap[lid] || 0));
      if (msgTime <= lastRead) continue;

      const isMyShopListing = Boolean(user?.id && sellerId === user.id);
      const isSelfSent = msg.senderId
        ? msg.senderId === user.id
        : (isMyShopListing && msg.senderRole === 'seller') ||
          (!isMyShopListing &&
            msg.senderRole === 'buyer' &&
            currentUserNameLower &&
            String(msg.senderName || '').trim().toLowerCase().startsWith(currentUserNameLower));

      if (!isSelfSent) {
        byThread[threadKey] = (byThread[threadKey] || 0) + 1;
        byListing[lid] = (byListing[lid] || 0) + 1;
      }
    }
    return { unreadByThread: byThread, unreadByListing: byListing };
  }, [myMessages, readThreadsByUser, currentUserKey, allListings, user, isAuthenticated]);

  const unreadMessagesCount = useMemo(
    () => Object.values(unreadByThread).reduce((sum, n) => sum + n, 0),
    [unreadByThread]
  );

  const [recentlyViewedIds, setRecentlyViewedIds] = useState(() => {
    try {
      const raw = JSON.parse(safeStorageGet(RECENTLY_VIEWED_KEY, '[]') || '[]');
      return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string').slice(0, 12) : [];
    } catch {
      return [];
    }
  });

  const [dismissedNotifIds, setDismissedNotifIds] = useState(() => {
    try {
      const raw = JSON.parse(safeStorageGet(DISMISSED_NOTIFS_KEY, '[]') || '[]');
      return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string').slice(0, 100) : [];
    } catch {
      return [];
    }
  });

  const trackRecentlyViewed = useCallback((listingId) => {
    if (!listingId) return;
    setRecentlyViewedIds((prev) => {
      const next = [listingId, ...prev.filter((id) => id !== listingId)].slice(0, 12);
      safeStorageSet(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    setRecentlyViewedIds([]);
    safeStorageRemove(RECENTLY_VIEWED_KEY);
  }, []);

  const recentlyViewedListings = useMemo(() => {
    if (recentlyViewedIds.length === 0) return [];
    const byId = new Map(allListings.map((item) => [item.id, item]));
    return recentlyViewedIds.map((id) => byId.get(id)).filter(Boolean);
  }, [allListings, recentlyViewedIds]);

  async function handleUpdateProfile({ name, role, school }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để cập nhật hồ sơ.');
    }
    const res = await updateMyProfile({ name, role, school });
    if (res?.user) {
      setUser(res.user);
      safeStorageSet('unico_user', JSON.stringify(res.user));
    }
    return res;
  }

  async function handleChangePassword({ currentPassword, newPassword }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để đổi mật khẩu.');
    }
    return changeMyPassword({ currentPassword, newPassword });
  }

  const notifications = useMemo(() => {
    if (!isAuthenticated || !user) return [];
    const dismissedSet = new Set(dismissedNotifIds);
    const list = [];

    const unreadEntries = Object.entries(unreadByThread).filter(([, count]) => count > 0);
    for (const [threadKey, count] of unreadEntries.slice(0, 5)) {
      const [lid, bid = ''] = threadKey.split('::');
      const item = allListings.find((x) => x.id === lid);
      const id = `msg-${threadKey}-${count}`;
      const queryParts = [];
      if (lid && lid !== 'general') queryParts.push(`listingId=${encodeURIComponent(lid)}`);
      if (bid) queryParts.push(`buyerId=${encodeURIComponent(bid)}`);
      const threadLatestMsg = myMessages
        .filter((m) => {
          const mLid = m.listingId || 'general';
          const mSeller = item?.sellerId || m.sellerId || '';
          return makeMessageThreadKey(mLid, resolveMessageBuyerKey(m, mSeller)) === threadKey;
        })
        .reduce((latest, m) => {
          const t = m?.createdAt ? new Date(m.createdAt).getTime() : 0;
          return t > latest.ts ? { ts: t, iso: m.createdAt } : latest;
        }, { ts: 0, iso: null });
      list.push({
        id,
        type: 'message',
        title: `${count} tin nhắn mới`,
        body: item ? `Về tin ${item.title}` : 'Bạn có tin nhắn mới trong hộp thư UniCo',
        to: queryParts.length ? `/messages?${queryParts.join('&')}` : '/messages',
        read: dismissedSet.has(id),
        createdAt: threadLatestMsg.iso || new Date().toISOString()
      });
    }

    const isOrderSellerForUser = (ord) =>
      Boolean(
        user?.id &&
          (ord.sellerId === user.id ||
            (Array.isArray(ord.sellerIds) && ord.sellerIds.includes(user.id)) ||
            (Array.isArray(ord.items) && ord.items.some((it) => it.sellerId === user.id)))
      );

    const activeUserOrders = orders
      .filter((ord) => !ord._syntheticDirectReview && (ord.buyerId === user.id || isOrderSellerForUser(ord)))
      .filter((ord) => ['awaiting_payment', 'escrow_holding', 'delivered', 'disputed'].includes(ord.status))
      .slice(0, 6);

    for (const ord of activeUserOrders) {
      const isSeller = isOrderSellerForUser(ord);
      const statusText =
        ord.status === 'awaiting_payment'
          ? isSeller ? 'Khách đang chờ thanh toán' : 'Cần thanh toán đơn hàng trong 30 phút'
          : ord.status === 'escrow_holding'
            ? isSeller ? 'KnosPay đang giữ tiền — chuẩn bị giao hàng' : 'KnosPay đang giữ tiền an toàn'
            : ord.status === 'delivered'
              ? isSeller ? 'Đã giao — chờ người mua xác nhận' : 'Người bán đã giao — kiểm tra & xác nhận'
              : 'Đơn đang có khiếu nại cần trọng tài hỗ trợ';
      const id = `ord-${ord.id}-${ord.status}`;
      list.push({
        id,
        type: ord.status === 'disputed' ? 'warning' : 'order',
        title: `Đơn #${ord.orderCode || ord.id.slice(-6)}`,
        body: statusText,
        to: `/orders/${encodeURIComponent(ord.id)}`,
        read: dismissedSet.has(id),
        createdAt: ord.updatedAt || ord.createdAt || new Date().toISOString()
      });
    }

    if (!user.verified) {
      const id = `ekyc-unverified-${user.id}`;
      list.push({
        id,
        type: 'verify',
        title: user.verifiedMethod === 'pending_review' ? 'Hồ sơ eKYC đang chờ duyệt' : 'Xác thực HSSV để mở khóa đăng bán',
        body: user.verifiedMethod === 'pending_review'
          ? 'Quản trị viên sẽ duyệt thẻ HSSV của bạn trong thời gian sớm nhất.'
          : 'Xác thực bằng email .edu hoặc thẻ HSSV để đăng tin và mua đơn trên 200.000₫.',
        to: '/profile?section=verify',
        read: dismissedSet.has(id),
        createdAt: user.createdAt || new Date().toISOString()
      });
    }

    return list;
  }, [isAuthenticated, user, unreadByThread, allListings, orders, dismissedNotifIds]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback((notifId) => {
    if (!notifId) return;
    setDismissedNotifIds((prev) => {
      if (prev.includes(notifId)) return prev;
      const next = [notifId, ...prev].slice(0, 100);
      safeStorageSet(DISMISSED_NOTIFS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    const ids = notifications.map((n) => n.id);
    if (ids.length === 0) return;
    setDismissedNotifIds((prev) => {
      const next = Array.from(new Set([...ids, ...prev])).slice(0, 100);
      safeStorageSet(DISMISSED_NOTIFS_KEY, JSON.stringify(next));
      return next;
    });
  }, [notifications]);

  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const favorites = useMemo(() => {
    const byId = new Map(allListings.map((item) => [item.id, item]));
    return favoriteIds.map((id) => byId.get(id)).filter(Boolean);
  }, [allListings, favoriteIds]);
  const favoritesCount = favorites.length;

  const value = {
    viewport,
    isMobile: viewport.isMobile,
    isTablet: viewport.isTablet,
    isDesktop: viewport.isDesktop,
    isTouchDevice: viewport.isTouchDevice,
    theme,
    setTheme,
    toggleTheme: () => setTheme((t) => (t === 'light' ? 'dark' : 'light')),
    workspaceMode,
    setWorkspaceMode,
    backendStatus,
    backendOnline,
    retryBackendConnection,
    unverifiedOrderLimit,
    knosPayFeeRate,
    listings,
    allListings,
    orders: isAuthenticated ? orders : [],
    messages: isAuthenticated ? myMessages : [],
    unreadByThread,
    unreadByListing,
    unreadMessagesCount,
    markThreadAsRead,
    markAllThreadsAsRead,
    reviews,
    loading,
    filters,
    setFilters,
    favoriteIds,
    favoriteIdSet,
    favorites,
    favoritesCount,
    isFavorite: (id) => isAuthenticated && favoriteIdSet.has(id),
    toggleFavorite,
    removeFavorite,
    clearFavorites,
    user,
    isAuthenticated,
    isAdminAccount,
    adminMode,
    isAdminModeActive,
    setAdminMode,
    handleRegisterAccount,
    handleLoginAccount,
    handleUpdateProfile,
    handleChangePassword,
    logoutUser,
    recentlyViewedListings,
    trackRecentlyViewed,
    clearRecentlyViewed,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    handleCreateListing,
    handleUpdateListing,
    handleDeleteListing,
    handleVerifyStudent,
    handleSendEduOtp,
    handleVerifyEduOtp,
    handleCheckoutOrder,
    handleConfirmPayment,
    handleUpdateOrderStatus,
    handleSendMessage,
    handleCreateReview,
    refreshListings,
    refreshAll
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore phải nằm trong StoreProvider');
  return ctx;
}
