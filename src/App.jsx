import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import Navbar from './components/Navbar';
import LeftSidebar from './components/LeftSidebar';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import AppPreloader from './components/AppPreloader';
import { EASE_CRAFT } from './components/MotionPrimitives';
import RouteErrorBoundary from './components/RouteErrorBoundary';
import HomePage from './pages/HomePage';
import ListingDetailPage from './pages/ListingDetailPage';
import SchoolsPage from './pages/SchoolsPage';
import KnosPayPage from './pages/KnosPayPage';
import HelpPage from './pages/HelpPage';
import SellerProfilePage from './pages/SellerProfilePage';
import {
  QuickChatModal,
  FavoritesModal,
  DirectCheckoutModal
} from './components/BuyerModals';

function lazyWithRetry(importer, retries = 2) {
  return lazy(async () => {
    let lastErr;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        return await importer();
      } catch (err) {
        lastErr = err;
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        }
      }
    }
    try {
      const key = 'unico_chunk_reload_at';
      const lastReload = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - lastReload > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
        return new Promise(() => {});
      }
    } catch {
      // fallback to ErrorBoundary
    }
    throw lastErr;
  });
}

const loadSellerDashboard = () => import('./pages/SellerDashboard');
const loadMessagesPage = () => import('./pages/MessagesPage');
const loadAuthPage = () => import('./pages/AuthPage');
const loadProfilePage = () => import('./pages/ProfilePage');
const loadOrdersPage = () => import('./pages/OrdersPage');
const loadOrderDetailPage = () => import('./pages/OrderDetailPage');
const loadSellFormPage = () => import('./pages/SellFormPage');
const loadAdminModerationPage = () => import('./pages/AdminModerationPage');

const SellerDashboard = lazyWithRetry(loadSellerDashboard);
const MessagesPage = lazyWithRetry(loadMessagesPage);
const AuthPage = lazyWithRetry(loadAuthPage);
const ProfilePage = lazyWithRetry(loadProfilePage);
const OrdersPage = lazyWithRetry(loadOrdersPage);
const OrderDetailPage = lazyWithRetry(loadOrderDetailPage);
const SellFormPage = lazyWithRetry(loadSellFormPage);
const AdminModerationPage = lazyWithRetry(loadAdminModerationPage);

const IDLE_PRELOADERS = [
  loadAuthPage,
  loadOrdersPage,
  loadOrderDetailPage,
  loadMessagesPage,
  loadProfilePage,
  loadSellerDashboard,
  loadSellFormPage
];

function RouteFallback() {
  return (
    <div className="mx-auto w-full px-1 py-4 py-10">
      <div className="rounded-2xl bg-surface/95 p-6 space-y-3 animate-pulse shadow-[var(--shadow-sm)]">
        <div className="h-5 w-48 rounded-md bg-surfaceAlt" />
        <div className="h-3.5 w-72 rounded-md bg-surfaceAlt" />
        <div className="grid grid-cols-1 sm:grid-cols-3 3xl:grid-cols-4 gap-3 pt-2">
          <div className="h-28 rounded-xl bg-surfaceAlt" />
          <div className="h-28 rounded-xl bg-surfaceAlt" />
          <div className="h-28 rounded-xl bg-surfaceAlt" />
          <div className="hidden 3xl:block h-28 rounded-xl bg-surfaceAlt" />
        </div>
      </div>
    </div>
  );
}

function RequireAuth({ children, onNotify }) {
  const { isAuthenticated } = useStore();
  const location = useLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      onNotify?.('Vui lòng đăng nhập tài khoản để sử dụng chức năng này.');
    }
  }, [isAuthenticated, onNotify]);

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth?redirect=${redirect}`} replace />;
  }

  return children;
}

function UniCoShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isMobile, setWorkspaceMode, user, isAuthenticated, allListings, orders } = useStore();

  const [chatListing, setChatListing] = useState(null);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [checkoutItem, setCheckoutItem] = useState(null);
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);

  const notify = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setChatListing(null);
      setFavoritesOpen(false);
      setCheckoutItem(null);
    }
  }, [isAuthenticated]);

  const requireAuthAction = useCallback(
    (callback, message = 'Vui lòng đăng nhập tài khoản để sử dụng chức năng này.') => {
      if (!isAuthenticated) {
        notify(message);
        const redirect = encodeURIComponent(location.pathname + location.search);
        navigate(`/auth?redirect=${redirect}`);
        return;
      }
      callback();
    },
    [isAuthenticated, notify, location.pathname, location.search, navigate]
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (location.pathname === '/seller-center') {
      setWorkspaceMode('seller');
    } else if (location.pathname === '/') {
      setWorkspaceMode('buyer');
    }
  }, [location.pathname, setWorkspaceMode]);

  useEffect(() => {
    let pageTitle = 'Trang chủ';
    if (location.pathname === '/seller-center') {
      pageTitle = 'Kênh người bán';
    } else if (location.pathname.startsWith('/listing/')) {
      const listingId = decodeURIComponent(location.pathname.slice('/listing/'.length));
      const matched = allListings.find((x) => x.id === listingId);
      pageTitle = matched?.title || 'Chi tiết sản phẩm';
    } else if (location.pathname.startsWith('/seller/')) {
      const sellerParam = new URLSearchParams(location.search).get('seller');
      pageTitle = sellerParam ? `Shop ${sellerParam}` : 'Hồ sơ người bán';
    } else if (location.pathname === '/messages') {
      pageTitle = 'Hộp thư tin nhắn';
    } else if (location.pathname === '/auth') {
      pageTitle = 'Đăng nhập & Đăng ký';
    } else if (location.pathname === '/profile') {
      pageTitle = 'Hồ sơ cá nhân';
    } else if (location.pathname === '/orders') {
      pageTitle = 'Đơn hàng & KnosPay';
    } else if (location.pathname.startsWith('/orders/')) {
      const oid = decodeURIComponent(location.pathname.slice('/orders/'.length));
      const matchedOrd = orders.find((o) => o.id === oid || o.orderCode === oid);
      pageTitle = matchedOrd ? `Đơn #${matchedOrd.orderCode}` : 'Chi tiết đơn hàng';
    } else if (location.pathname === '/sell/new') {
      pageTitle = 'Đăng tin mới';
    } else if (location.pathname.startsWith('/sell/edit/')) {
      pageTitle = 'Chỉnh sửa tin đăng';
    } else if (location.pathname === '/knospay') {
      pageTitle = 'Trung tâm An toàn KnosPay';
    } else if (location.pathname === '/schools') {
      pageTitle = 'Khám phá theo Trường';
    } else if (location.pathname.startsWith('/campus/')) {
      const schoolName = decodeURIComponent(location.pathname.slice('/campus/'.length));
      pageTitle = `Chợ nội khu ${schoolName}`;
    } else if (location.pathname === '/help') {
      pageTitle = 'Quy định & Hỏi đáp';
    } else if (location.pathname === '/admin') {
      pageTitle = 'Kiểm duyệt & Trọng tài KnosPay';
    }

    if (chatListing) pageTitle = 'Nhắn tin';
    else if (checkoutItem) pageTitle = 'Đặt mua';
    else if (favoritesOpen) pageTitle = 'Sản phẩm đã tim';
    document.title = `${pageTitle} — UniCo`;
  }, [
    location.pathname,
    location.search,
    allListings,
    orders,
    chatListing,
    checkoutItem,
    favoritesOpen
  ]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let cancelled = false;
    const preloadAll = () => {
      if (cancelled) return;
      IDLE_PRELOADERS.forEach((loader, idx) => {
        setTimeout(() => {
          if (!cancelled) loader().catch(() => {});
        }, idx * 220);
      });
    };
    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(preloadAll, { timeout: 2500 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback?.(idleId);
      };
    }
    const timerId = setTimeout(preloadAll, 1600);
    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      if (chatListing) setChatListing(null);
      else if (checkoutItem) setCheckoutItem(null);
      else if (favoritesOpen) setFavoritesOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [chatListing, checkoutItem, favoritesOpen]);

  function openCreateSell() {
    if (!isAuthenticated) {
      notify('Vui lòng đăng nhập tài khoản để đăng bán sản phẩm.');
      navigate('/auth?redirect=%2Fsell%2Fnew');
      return;
    }
    if (!user?.verified) {
      notify(
        'Tài khoản chưa xác thực HSSV chỉ được xem và mua đơn tối đa 200.000₫. Vui lòng xác thực để đăng bán'
      );
      navigate('/profile?section=verify&redirect=%2Fsell%2Fnew');
      return;
    }
    navigate('/sell/new');
  }

  function openEditSell(item) {
    if (!isAuthenticated) {
      notify('Vui lòng đăng nhập tài khoản để chỉnh sửa tin đăng.');
      navigate('/auth');
      return;
    }
    if (!item?.id) return;
    navigate(`/sell/edit/${encodeURIComponent(item.id)}`);
  }

  const isStandaloneAuth = location.pathname === '/auth';
  const openQuickChat = useCallback(
    (item) => requireAuthAction(() => setChatListing(item), 'Vui lòng đăng nhập để nhắn tin với người bán.'),
    [requireAuthAction]
  );

  return (
    <div className="min-h-[100svh] overflow-x-clip text-ink flex flex-col">
      {!isStandaloneAuth && (
        <Navbar
          onOpenFavorites={() =>
            requireAuthAction(() => setFavoritesOpen(true), 'Vui lòng đăng nhập để xem danh sách đã tim.')
          }
        />
      )}

      <div className={isStandaloneAuth ? 'flex-1' : 'mx-auto flex w-full max-w-[1560px] flex-1 items-start gap-5 xl:gap-6 px-3 sm:px-5 lg:px-6 pt-3 sm:pt-4'}>
        {!isStandaloneAuth && <LeftSidebar onOpenSell={openCreateSell} />}
        <main className="min-w-0 flex-1">
        <RouteErrorBoundary
          resetKey={`${location.pathname}${location.search}`}
          onGoHome={() => navigate('/')}
        >
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  onSelectListing={(item) => {
                    if (item?.id) navigate(`/listing/${item.id}`);
                  }}
                  onOpenChat={openQuickChat}
                  onNotify={notify}
                />
              }
            />
            <Route
              path="/seller-center"
              element={
                <RequireAuth onNotify={notify}>
                  <SellerDashboard
                    onOpenSell={openCreateSell}
                    onEditListing={openEditSell}
                    onOpenAuth={() => navigate('/profile?section=verify')}
                    onNotify={notify}
                  />
                </RequireAuth>
              }
            />
            <Route
              path="/listing/:id"
              element={
                <ListingDetailPage
                  onOpenChat={(item) =>
                    requireAuthAction(() => setChatListing(item), 'Vui lòng đăng nhập để nhắn tin với người bán.')
                  }
                  onQuickOrder={(item) =>
                    requireAuthAction(() => setCheckoutItem(item), 'Vui lòng đăng nhập để đặt mua sản phẩm.')
                  }
                  onNotify={notify}
                />
              }
            />
            <Route
              path="/seller/:sellerId"
              element={<SellerProfilePage onOpenChat={openQuickChat} onNotify={notify} />}
            />
            <Route
              path="/messages"
              element={
                <RequireAuth onNotify={notify}>
                  <MessagesPage
                    onQuickOrder={(item) =>
                      requireAuthAction(() => setCheckoutItem(item), 'Vui lòng đăng nhập để đặt mua sản phẩm.')
                    }
                    onNotify={notify}
                  />
                </RequireAuth>
              }
            />
            <Route path="/auth" element={<AuthPage onNotify={notify} />} />
            <Route
              path="/profile"
              element={
                <RequireAuth onNotify={notify}>
                  <ProfilePage onOpenChat={openQuickChat} onNotify={notify} />
                </RequireAuth>
              }
            />
            <Route
              path="/orders"
              element={
                <RequireAuth onNotify={notify}>
                  <OrdersPage onNotify={notify} />
                </RequireAuth>
              }
            />
            <Route
              path="/orders/:orderId"
              element={
                <RequireAuth onNotify={notify}>
                  <OrderDetailPage onNotify={notify} />
                </RequireAuth>
              }
            />
            <Route
              path="/sell/new"
              element={
                <RequireAuth onNotify={notify}>
                  <SellFormPage onNotify={notify} />
                </RequireAuth>
              }
            />
            <Route
              path="/sell/edit/:id"
              element={
                <RequireAuth onNotify={notify}>
                  <SellFormPage onNotify={notify} />
                </RequireAuth>
              }
            />
            <Route path="/knospay" element={<KnosPayPage />} />
            <Route path="/schools" element={<SchoolsPage onOpenChat={openQuickChat} onNotify={notify} />} />
            <Route path="/campus/:school" element={<SchoolsPage onOpenChat={openQuickChat} onNotify={notify} />} />
            <Route path="/help" element={<HelpPage />} />
            <Route
              path="/admin"
              element={
                <RequireAuth onNotify={notify}>
                  <AdminModerationPage onNotify={notify} />
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        </RouteErrorBoundary>
        </main>
      </div>

      {!isStandaloneAuth && <Footer isMobile={isMobile} isAuthenticated={isAuthenticated} />}

      {!isStandaloneAuth && <MobileBottomNav onOpenSell={openCreateSell} />}

      <QuickChatModal
        listing={chatListing}
        onClose={() => setChatListing(null)}
        onNotify={notify}
      />

      <FavoritesModal
        open={favoritesOpen}
        onClose={() => setFavoritesOpen(false)}
        onSelectItem={(item) => {
          if (item?.id) navigate(`/listing/${item.id}`);
        }}
        onQuickOrder={(item) => setCheckoutItem(item)}
        onNotify={notify}
      />

      <DirectCheckoutModal
        item={checkoutItem}
        onClose={() => setCheckoutItem(null)}
        onOpenAuth={() => navigate('/profile?section=verify')}
        onOpenOrders={(orderId) =>
          navigate(orderId ? `/orders/${encodeURIComponent(orderId)}` : '/orders')
        }
        onNotify={notify}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            key="unico-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 18, scale: 0.94, filter: 'blur(4px)' }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              filter: 'blur(0px)',
              transition: { duration: 0.28, ease: EASE_CRAFT }
            }}
            exit={{
              opacity: 0,
              y: 10,
              scale: 0.96,
              filter: 'blur(3px)',
              transition: { duration: 0.14, ease: 'easeIn' }
            }}
            className={`group-fade fixed z-50 flex items-start gap-3 rounded-xl bg-ink px-4 py-3 text-xs font-medium text-canvas shadow-[var(--shadow-float)] ${
              isMobile ? 'bottom-safe-offset left-3 right-3' : 'bottom-5 right-5 max-w-sm'
            }`}
          >
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brandAmber" />
            <span className="flex-1 leading-relaxed">{toast}</span>
            <button
              type="button"
              onClick={() => setToast('')}
              aria-label="Đóng thông báo"
              className="shrink-0 text-canvas/70 hover:text-canvas transition-colors duration-150 ease-unslop"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <AppPreloader />
        <UniCoShell />
      </StoreProvider>
    </MotionConfig>
  );
}
