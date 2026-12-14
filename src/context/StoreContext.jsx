import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import useViewport from '../hooks/useViewport';
import {
  checkBackendHealth,
  confirmOrderPayment,
  createListing,
  createOrder,
  createReview,
  deleteListing,
  fetchListings,
  fetchMessages,
  fetchOrders,
  fetchReviews,
  resetDemoData,
  sendMessage,
  updateListing,
  updateOrderStatus,
  verifyStudentAccount
} from '../services/api';

const StoreContext = createContext(null);

const DEFAULT_DEMO_USERS = [
  {
    id: 'u-demo-thpt',
    name: 'Nguyễn Minh Quân',
    role: 'Học sinh THPT',
    school: 'THPT Tùng Thiện',
    contact: 'minhquan.11a1@tungthien.edu.vn',
    verifiedMethod: 'card_and_face',
    verified: true
  },
  {
    id: 'u-demo-uni',
    name: 'Trần Đăng Khoa',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Bách Khoa Hà Nội',
    contact: 'khoa.td@hust.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true
  }
];

export function StoreProvider({ children }) {
  const viewport = useViewport();
  const [theme, setTheme] = useState(() => localStorage.getItem('unico_theme') || 'light');
  const [workspaceMode, setWorkspaceMode] = useState('buyer');
  const [backendStatus, setBackendStatus] = useState('connecting');
  const backendOnline = backendStatus === 'online';
  const [unverifiedOrderLimit, setUnverifiedOrderLimit] = useState(200000);
  const [knosPayFeeRate, setKnosPayFeeRate] = useState(0.02);
  const [demoUsers, setDemoUsers] = useState(DEFAULT_DEMO_USERS);

  const [listings, setListings] = useState([]);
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

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('unico_cart') || '[]');
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('unico_user') || 'null');
    } catch {
      return null;
    }
  });

  const hasLoadedListingsRef = useRef(false);
  const cartRef = useRef(cart);
  cartRef.current = cart;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('unico_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('unico_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (user) localStorage.setItem('unico_user', JSON.stringify(user));
    else localStorage.removeItem('unico_user');
  }, [user]);

  async function refreshListings(nextFilters = filters) {
    if (!hasLoadedListingsRef.current) {
      setLoading(true);
    }
    const [filteredRes, allRes] = await Promise.all([
      fetchListings(nextFilters),
      fetchListings({ type: 'all', category: 'all', q: '', sort: 'newest' })
    ]);
    setListings(filteredRes.items);
    setAllListings(allRes.items);
    if (allRes.items.length > 0) {
      const validIds = new Set(allRes.items.map((x) => x.id));
      setCart((prev) => {
        const cleaned = prev.filter((c) => validIds.has(c.id));
        return cleaned.length === prev.length ? prev : cleaned;
      });
    }
    setBackendStatus(filteredRes.online ? 'online' : 'offline');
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

  async function refreshAll(nextFilters = filters) {
    await Promise.all([
      refreshListings(nextFilters),
      refreshOrders(),
      refreshMessages(),
      refreshReviews()
    ]);
  }

  useEffect(() => {
    checkBackendHealth().then((info) => {
      setUnverifiedOrderLimit(info.unverifiedOrderLimit);
      setKnosPayFeeRate(info.knosPayFeeRate);
      if (info.demoUsers?.length) setDemoUsers(info.demoUsers);
      if (!info.ok) {
        setBackendStatus((prev) => (prev === 'online' ? 'online' : 'offline'));
      }
    });
    refreshOrders();
    refreshMessages();
    refreshReviews();
  }, []);

  useEffect(() => {
    refreshListings(filters);
  }, [filters.type, filters.category, filters.q, filters.sort]);

  function addToCart(item, qty = 1) {
    const safeQty = Math.max(1, Number(qty) || 1);
    const is2hand = item.type === '2hand';
    const liveItem = allListings.find((l) => l.id === item.id) || item;
    const maxStock = is2hand ? (typeof liveItem.stock === 'number' ? liveItem.stock : 1) : null;

    if (is2hand && maxStock <= 0) {
      return { ok: false, message: 'Món đồ 2hand này đã có người đặt mua.' };
    }

    const currentCart = cartRef.current;
    const existingIdx = currentCart.findIndex((x) => x.id === item.id);
    if (existingIdx >= 0) {
      const nextQty = currentCart[existingIdx].qty + safeQty;
      if (maxStock !== null && nextQty > maxStock) {
        return { ok: false, message: `Đồ 2hand này chỉ còn tối đa ${maxStock} sản phẩm trong kho.` };
      }
      const nextCart = [...currentCart];
      nextCart[existingIdx] = { ...nextCart[existingIdx], qty: nextQty, stock: maxStock };
      cartRef.current = nextCart;
      setCart(nextCart);
      return { ok: true, message: 'Đã cập nhật số lượng trong giỏ hàng!' };
    }

    const nextCart = [
      ...currentCart,
      {
        id: item.id,
        title: liveItem.title,
        type: liveItem.type,
        price: Number(liveItem.price) || 0,
        image: liveItem.image,
        school: liveItem.school,
        sellerId: liveItem.sellerId || 'u-local',
        sellerName: liveItem.sellerName,
        stock: maxStock,
        qty: maxStock !== null ? Math.min(safeQty, maxStock) : safeQty
      }
    ];
    cartRef.current = nextCart;
    setCart(nextCart);
    return { ok: true, message: 'Đã thêm vào giỏ hàng!' };
  }

  function updateCartQty(id, delta) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.qty + delta;
          if (item.type === '2hand') {
            const live = allListings.find((l) => l.id === id);
            const maxStock = typeof live?.stock === 'number' ? live.stock : (typeof item.stock === 'number' ? item.stock : 1);
            return { ...item, qty: Math.min(nextQty, maxStock) };
          }
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  }

  function removeFromCart(id) {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }

  function clearCart() {
    setCart([]);
  }

  function switchDemoUser(presetUser) {
    setUser(presetUser || null);
  }

  async function handleResetDemo() {
    const res = await resetDemoData();
    clearCart();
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
    const res = await verifyStudentAccount({ ...payload, school, contact });
    setUser(res.user);
    return res;
  }

  async function handleCheckoutOrder({ paymentMode, paymentMethod, pickupNote, orderRequirement, desiredDeadline }) {
    if (!Array.isArray(cart) || cart.length === 0) {
      throw new Error('Giỏ hàng đang trống — hãy thêm ít nhất 1 món trước khi tạo đơn.');
    }
    if (!user?.verified && cartTotal > unverifiedOrderLimit) {
      throw new Error(
        `Tài khoản chưa xác thực chỉ được mua đơn giá trị thấp <= ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫. Vui lòng xác thực HSSV để tiếp tục.`
      );
    }
    const createdOrder = await createOrder({
      items: cart,
      paymentMode,
      paymentMethod,
      pickupNote,
      orderRequirement,
      desiredDeadline,
      buyerId: user?.id || 'guest',
      buyerName: user?.name || 'Khách chưa xác thực',
      buyerSchool: user?.school || 'Chưa xác thực trường',
      buyerVerified: Boolean(user?.verified)
    });
    clearCart();
    await refreshOrders();
    await refreshListings(filters);
    return createdOrder;
  }

  async function handleConfirmPayment(orderId) {
    const updated = await confirmOrderPayment(orderId, user?.id || 'guest');
    await refreshOrders();
    return updated;
  }

  async function handleUpdateOrderStatus(orderId, status, options = {}) {
    const opts =
      typeof options === 'string'
        ? { disputeReason: options }
        : (options || {});
    const updated = await updateOrderStatus(orderId, status, {
      ...opts,
      actorId: opts.actorId || user?.id || 'guest'
    });
    await Promise.all([refreshOrders(), refreshListings(filters)]);
    return updated;
  }

  async function handleSendMessage({ listingId, listingTitle, senderRole, text }) {
    const msg = await sendMessage({
      listingId,
      listingTitle,
      senderRole,
      senderName: user ? `${user.name} (${user.school})` : 'Khách quan tâm',
      text
    });
    await refreshMessages();
    return msg;
  }

  async function handleCreateReview({ listingId, orderId, rating, comment }) {
    const rev = await createReview(
      {
        listingId,
        orderId,
        reviewerName: user?.name || 'Khách mua hàng',
        reviewerSchool: user?.school || 'Thành viên UniCo',
        rating,
        comment
      },
      user?.id || 'guest'
    );
    await Promise.all([refreshReviews(), refreshOrders(), refreshListings(filters)]);
    return rev;
  }

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + (Number(i.qty) || 0), 0), [cart]);
  const cartTotal = useMemo(
    () => cart.reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.qty) || 0), 0),
    [cart]
  );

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
    orders,
    messages,
    reviews,
    loading,
    filters,
    setFilters,
    cart,
    cartCount,
    cartTotal,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    user,
    switchDemoUser,
    logoutUser: () => setUser(null),
    handleResetDemo,
    handleCreateListing,
    handleUpdateListing,
    handleDeleteListing,
    handleVerifyStudent,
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
