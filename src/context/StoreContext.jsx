import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import useViewport from '../hooks/useViewport';
import { ADMIN_DEMO_USER, DEFAULT_FAVORITE_IDS_BY_USER, DEMO_USERS } from '../data/constants';
import {
  checkBackendHealth,
  confirmOrderPayment,
  createListing,
  createOrder,
  createReview,
  deleteListing,
  fetchBootstrap,
  fetchListings,
  readInstantSnapshot,
  fetchMessages,
  fetchOrders,
  fetchReviews,
  resetDemoData,
  sendMessage,
  syncStaticUser,
  updateListing,
  updateOrderStatus,
  verifyStudentAccount
} from '../services/api';

const StoreContext = createContext(null);

const READ_THREADS_KEY = 'unico_read_threads_v1';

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
  const [demoUsers, setDemoUsers] = useState(DEMO_USERS);

  const [allListings, setAllListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    type: 'all',
    category: 'all',
    q: '',
    sort: 'newest'
  });

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(safeStorageGet('unico_user', 'null') || 'null');
    } catch {
      return null;
    }
  });

  const [favoriteIdsByUser, setFavoriteIdsByUser] = useState(() => {
    const defaults = DEFAULT_FAVORITE_IDS_BY_USER;
    try {
      const savedMap = JSON.parse(safeStorageGet('unico_favorites_by_user_v1', 'null') || 'null');
      if (savedMap && typeof savedMap === 'object') {
        return { ...defaults, ...savedMap };
      }
      const legacy = JSON.parse(safeStorageGet('unico_favorites', 'null') || 'null');
      if (Array.isArray(legacy) && legacy.length > 0) {
        return { ...defaults, guest: legacy };
      }
      return { ...defaults };
    } catch {
      return { ...defaults };
    }
  });

  const isAuthenticated = Boolean(user && user.id && user.id !== 'guest');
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
    if (user) safeStorageSet('unico_user', JSON.stringify(user));
    else safeStorageRemove('unico_user');
  }, [user]);

  useEffect(() => {
    safeStorageSet(READ_THREADS_KEY, JSON.stringify(readThreadsByUser));
  }, [readThreadsByUser]);

  const listings = useMemo(() => {
    const activeType = filters?.type === 'favorites' ? 'all' : (filters?.type || 'all');
    const activeCat = filters?.category || 'all';
    const activeSchool = filters?.school || 'all';
    const q = String(filters?.q || '').trim().toLowerCase();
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
      items = items.filter((item) =>
        String(item.title || '').toLowerCase().includes(q) ||
        String(item.category || '').toLowerCase().includes(q) ||
        String(item.school || '').toLowerCase().includes(q) ||
        String(item.sellerName || '').toLowerCase().includes(q) ||
        String(item.description || '').toLowerCase().includes(q)
      );
    }
    const sorted = [...items];
    if (sort === 'price_asc') sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    else if (sort === 'price_desc') sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    else if (sort === 'popular') sorted.sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0));
    else sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return sorted;
  }, [allListings, filters?.type, filters?.category, filters?.school, filters?.q, filters?.sort]);

  async function refreshListings() {
    const reqId = ++listingsReqIdRef.current;
    if (!hasLoadedListingsRef.current) {
      setLoading(true);
    }
    const allRes = await fetchListings({ type: 'all', category: 'all', q: '', sort: 'newest' });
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

  async function refreshAll(nextFilters = filters) {
    const boot = await fetchBootstrap();
    if (boot?.online) {
      applyBootstrapPayload(boot);
      return;
    }
    await Promise.all([
      refreshListings(nextFilters),
      refreshOrders(),
      refreshMessages(),
      refreshReviews()
    ]);
  }

  useEffect(() => {
    let cancelled = false;
    let recoveryTimer = null;

    async function initBackend() {
      try {
        const snap = await readInstantSnapshot();
        if (!cancelled && snap?.listings?.length) {
          setAllListings(snap.listings);
          if (snap.orders?.length) setOrders(snap.orders);
          if (snap.messages?.length) setMessages(snap.messages);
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
      if (info.demoUsers?.length) { const hasAdmin = info.demoUsers.some((u) => u.id === ADMIN_DEMO_USER.id || u.isAdmin); setDemoUsers(hasAdmin ? info.demoUsers : [...info.demoUsers, ADMIN_DEMO_USER]); }

      if (info.ok) {
        setBackendStatus('online');
        const boot = await fetchBootstrap();
        if (cancelled) return;
        if (boot?.online) {
          applyBootstrapPayload(boot);
          return;
        }
        await Promise.all([refreshListings(), refreshOrders(), refreshMessages(), refreshReviews()]);
        return;
      }

      setBackendStatus((prev) => (prev === 'online' ? 'online' : 'offline'));
      await Promise.all([refreshOrders(), refreshMessages(), refreshReviews()]);

      // Nếu Render vẫn đang đánh thức (cold-start) thì tự ping ngầm lại sau 15s để chuyển mượt sang API
      if (info.isWakeup && !info.permissionDenied) {
        recoveryTimer = setTimeout(async () => {
          const retryInfo = await checkBackendHealth({ quick: true });
          if (cancelled || !retryInfo.ok) return;
          setBackendStatus('online');
          await refreshAll();
        }, 15000);
      }
    }

    initBackend();
    return () => {
      cancelled = true;
      if (recoveryTimer) clearTimeout(recoveryTimer);
    };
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

  const isAdminAccount = Boolean(user?.isAdmin || user?.id === ADMIN_DEMO_USER.id);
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

  function switchDemoUser(presetUser) {
    setUser(presetUser || null);
    if (!presetUser || !(presetUser.isAdmin || presetUser.id === ADMIN_DEMO_USER.id)) {
      setAdminMode('user');
    }
  }

  function handleRegisterBasicAccount({ name, role, school, contact }) {
    const cleanName = String(name || '').trim();
    const cleanSchool = String(school || '').trim();
    const cleanContact = String(contact || '').trim();
    if (!cleanName || !cleanSchool || !cleanContact) {
      throw new Error('Vui lòng nhập đầy đủ Họ tên, Trường/Cơ sở và Email hoặc SĐT.');
    }
    const basicUser = {
      id: `u-basic-${Date.now()}`,
      name: cleanName,
      role: String(role || 'Học sinh THPT').trim(),
      school: cleanSchool,
      contact: cleanContact,
      verifiedMethod: 'none',
      verified: false,
      createdAt: new Date().toISOString()
    };
    setUser(basicUser);
    syncStaticUser(basicUser);
    return {
      user: basicUser,
      message: `Đã tạo tài khoản cơ bản cho ${cleanName}. Bạn có thể xem và mua đơn <= ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫, hoặc xác thực HSSV để mở khóa đăng bán.`
    };
  }

  async function handleResetDemo() {
    const res = await resetDemoData();
    setFavoriteIdsByUser({ ...DEFAULT_FAVORITE_IDS_BY_USER });
    setReadThreadsByUser({});
    setUser((prev) => {
      if (!prev) return null;
      return demoUsers.find((u) => u.id === prev.id) || null;
    });
    const resetFilters = { type: 'all', category: 'all', q: '', sort: 'newest' };
    setFilters(resetFilters);
    await refreshAll(resetFilters);
    return res;
  }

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

    const created = await createListing(
      {
        ...payload,
        title,
        price,
        school,
        sellerName: payload.sellerName || user?.name || user?.school || 'Thành viên UniCo',
        sellerId: user?.id || 'u-local',
        verifiedSeller: true
      },
      user?.id || ''
    );
    await refreshListings(filters);
    return created;
  }

  async function handleUpdateListing(id, payload) {
    if (!user?.verified) {
      throw new Error('Bạn cần xác thực HSSV để chỉnh sửa tin đăng.');
    }
    const updated = await updateListing(id, payload, user.id);
    await refreshListings(filters);
    return updated;
  }

  async function handleDeleteListing(id) {
    if (!user?.verified) {
      throw new Error('Bạn cần xác thực HSSV để xóa tin đăng.');
    }
    await deleteListing(id, user.id);
    await refreshListings(filters);
  }

  async function handleVerifyStudent(payload) {
    const school = String(payload.school || '').trim();
    const contact = String(payload.contact || '').trim();
    if (!school || !contact) {
      throw new Error('Vui lòng nhập tên trường và email .edu hoặc SĐT/liên hệ.');
    }
    const existingUserId = user?.id && user.id !== 'guest' ? user.id : '';
    const res = await verifyStudentAccount({ ...payload, existingUserId, school, contact });
    setUser(res.user);
    return res;
  }

  function handleApproveCurrentUserVerification() {
    setUser((prev) => {
      if (!prev) return prev;
      const next = {
        ...prev,
        verified: true,
        verifiedMethod: prev.verifiedMethod === 'edu_email' ? 'edu_email' : 'student_card'
      };
      syncStaticUser(next);
      return next;
    });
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
      desiredDeadline,
      buyerId: user.id,
      buyerName: user.name,
      buyerSchool: user.school || 'Chưa xác thực trường',
      buyerVerified: Boolean(user.verified)
    });
    await refreshOrders();
    await refreshListings(filters);
    return createdOrder;
  }

  async function handleConfirmPayment(orderId) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để xác nhận thanh toán.');
    }
    const updated = await confirmOrderPayment(orderId, user.id);
    await refreshOrders();
    return updated;
  }

  async function handleUpdateOrderStatus(orderId, status, options = {}) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để thao tác trên đơn hàng.');
    }
    const opts =
      typeof options === 'string'
        ? { disputeReason: options }
        : (options || {});
    const updated = await updateOrderStatus(orderId, status, {
      ...opts,
      actorId: opts.actorId || user.id
    });
    await Promise.all([refreshOrders(), refreshListings(filters)]);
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

  const markAllThreadsAsRead = useCallback(() => {
    const now = Date.now();
    const listingIds = Array.from(new Set(messages.map((m) => m.listingId || 'general')));
    if (listingIds.length === 0) return;
    setReadThreadsByUser((prev) => {
      const userMap = { ...(prev[currentUserKey] || {}) };
      for (const lid of listingIds) {
        userMap[lid] = Math.max(Number(userMap[lid] || 0), now);
      }
      return {
        ...prev,
        [currentUserKey]: userMap
      };
    });
  }, [currentUserKey, messages]);

  async function handleSendMessage({ listingId, listingTitle, senderRole, text }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để nhắn tin với người bán.');
    }
    const msg = await sendMessage(
      {
        listingId,
        listingTitle,
        senderRole,
        senderName: `${user.name} (${user.school})`,
        text
      },
      user.id
    );
    await refreshMessages();
    const msgTime = msg?.createdAt ? new Date(msg.createdAt).getTime() : Date.now();
    markThreadAsRead(listingId, Math.max(Date.now(), Number.isFinite(msgTime) ? msgTime : Date.now()));
    return msg;
  }

  async function handleCreateReview({ listingId, orderId, rating, comment }) {
    if (!isAuthenticated) {
      throw new Error('Vui lòng đăng nhập để gửi đánh giá.');
    }
    const rev = await createReview(
      {
        listingId,
        orderId,
        reviewerName: user.name,
        reviewerSchool: user.school || 'Thành viên UniCo',
        rating,
        comment
      },
      user.id
    );
    await Promise.all([refreshReviews(), refreshOrders(), refreshListings(filters)]);
    return rev;
  }

  const unreadByListing = useMemo(() => {
    if (!isAuthenticated || !user) return {};
    const userReadMap = readThreadsByUser[currentUserKey] || {};
    const listingSellerMap = new Map(allListings.map((item) => [item.id, item.sellerId]));
    const currentUserNameLower = String(user?.name || '').trim().toLowerCase();

    const userThreadIds = new Set();
    for (const msg of messages) {
      const lid = msg.listingId || 'general';
      if (user?.id && listingSellerMap.get(lid) === user.id) {
        userThreadIds.add(lid);
      } else if (
        currentUserNameLower &&
        String(msg.senderName || '').trim().toLowerCase().startsWith(currentUserNameLower)
      ) {
        userThreadIds.add(lid);
      }
    }

    const counts = {};
    for (const msg of messages) {
      const lid = msg.listingId || 'general';
      if (!userThreadIds.has(lid)) continue;
      const msgTime = new Date(msg.createdAt || 0).getTime();
      const lastRead = Number(userReadMap[lid] || 0);
      if (msgTime <= lastRead) continue;

      const isMyShopListing = Boolean(user?.id && listingSellerMap.get(lid) === user.id);
      const isSelfSent =
        (isMyShopListing && msg.senderRole === 'seller') ||
        (!isMyShopListing && msg.senderRole === 'buyer' && currentUserNameLower && String(msg.senderName || '').trim().toLowerCase().startsWith(currentUserNameLower));

      if (!isSelfSent) {
        counts[lid] = (counts[lid] || 0) + 1;
      }
    }
    return counts;
  }, [messages, readThreadsByUser, currentUserKey, allListings, user, isAuthenticated]);

  const unreadMessagesCount = useMemo(
    () => Object.values(unreadByListing).reduce((sum, n) => sum + n, 0),
    [unreadByListing]
  );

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
    unverifiedOrderLimit,
    knosPayFeeRate,
    demoUsers,
    listings,
    allListings,
    orders: isAuthenticated ? orders : [],
    messages: isAuthenticated ? messages : [],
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
    switchDemoUser,
    handleRegisterBasicAccount,
    logoutUser: () => setUser(null),
    handleResetDemo,
    handleCreateListing,
    handleUpdateListing,
    handleDeleteListing,
    handleVerifyStudent,
    handleApproveCurrentUserVerification,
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
