import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import HomePage from './pages/HomePage';
import {
  QuickChatModal,
  FavoritesModal,
  DirectCheckoutModal
} from './components/BuyerModals';

const SellerDashboard = lazy(() => import('./pages/SellerDashboard'));
const ListingDetailPage = lazy(() => import('./pages/ListingDetailPage'));
const SellerProfilePage = lazy(() => import('./pages/SellerProfilePage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const SellFormPage = lazy(() => import('./pages/SellFormPage'));

function RouteFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <div className="rounded-2xl border border-borderSubtle bg-surface p-6 space-y-3 animate-pulse">
        <div className="h-5 w-48 rounded-md bg-surfaceAlt" />
        <div className="h-3.5 w-72 rounded-md bg-surfaceAlt" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="h-28 rounded-xl bg-surfaceAlt" />
          <div className="h-28 rounded-xl bg-surfaceAlt" />
          <div className="h-28 rounded-xl bg-surfaceAlt" />
        </div>
      </div>
    </div>
  );
}

function UniCoShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isMobile, workspaceMode, setWorkspaceMode, user, allListings } = useStore();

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
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname]);

  useEffect(() => {
    let pageTitle = workspaceMode === 'seller' ? 'Kênh người bán' : 'Trang chủ';
    if (location.pathname.startsWith('/listing/')) {
      const listingId = decodeURIComponent(location.pathname.slice('/listing/'.length));
      const matched = allListings.find((x) => x.id === listingId);
      pageTitle = matched?.title || 'Chi tiết sản phẩm';
    } else if (location.pathname.startsWith('/seller/')) {
      const sellerParam = new URLSearchParams(location.search).get('seller');
      pageTitle = sellerParam ? `Shop ${sellerParam}` : 'Hồ sơ người bán';
    } else if (location.pathname === '/messages') {
      pageTitle = 'Hộp thư tin nhắn';
    } else if (location.pathname === '/auth') {
      pageTitle = 'Tài khoản & Xác thực HSSV';
    } else if (location.pathname === '/profile') {
      pageTitle = 'Hồ sơ cá nhân';
    } else if (location.pathname === '/orders') {
      pageTitle = 'Đơn hàng & KnosPay';
    } else if (location.pathname === '/sell/new') {
      pageTitle = 'Đăng tin mới';
    } else if (location.pathname.startsWith('/sell/edit/')) {
      pageTitle = 'Chỉnh sửa tin đăng';
    }

    if (chatListing) pageTitle = 'Nhắn tin';
    else if (checkoutItem) pageTitle = 'Đặt mua';
    else if (favoritesOpen) pageTitle = 'Sản phẩm đã tim';
    document.title = `${pageTitle} — UniCo`;
  }, [
    location.pathname,
    location.search,
    workspaceMode,
    allListings,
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
    if (!user?.verified) {
      notify(
        'Tài khoản chưa xác thực HSSV chỉ được xem và mua đơn tối đa 200.000₫. Vui lòng xác thực để đăng bán'
      );
      navigate('/auth?tab=verify&redirect=%2Fsell%2Fnew');
      return;
    }
    navigate('/sell/new');
  }

  function openEditSell(item) {
    if (!item?.id) return;
    navigate(`/sell/edit/${encodeURIComponent(item.id)}`);
  }

  return (
    <div className={`min-h-[100svh] overflow-x-clip bg-canvas text-ink flex flex-col ${isMobile ? 'pb-20' : ''}`}>
      <Navbar onOpenFavorites={() => setFavoritesOpen(true)} />

      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route
              path="/"
              element={
                workspaceMode === 'buyer' ? (
                  <HomePage
                    onSelectListing={(item) => {
                      if (item?.id) navigate(`/listing/${item.id}`);
                    }}
                    onNotify={notify}
                  />
                ) : (
                  <SellerDashboard
                    onOpenSell={openCreateSell}
                    onEditListing={openEditSell}
                    onOpenAuth={() => navigate('/auth?tab=verify')}
                    onNotify={notify}
                  />
                )
              }
            />
            <Route
              path="/listing/:id"
              element={
                <ListingDetailPage
                  onOpenChat={(item) => setChatListing(item)}
                  onQuickOrder={(item) => setCheckoutItem(item)}
                  onNotify={notify}
                />
              }
            />
            <Route
              path="/seller/:sellerId"
              element={<SellerProfilePage onNotify={notify} />}
            />
            <Route
              path="/messages"
              element={
                <MessagesPage
                  onQuickOrder={(item) => setCheckoutItem(item)}
                  onNotify={notify}
                />
              }
            />
            <Route path="/auth" element={<AuthPage onNotify={notify} />} />
            <Route path="/profile" element={<ProfilePage onNotify={notify} />} />
            <Route path="/orders" element={<OrdersPage onNotify={notify} />} />
            <Route path="/sell/new" element={<SellFormPage onNotify={notify} />} />
            <Route path="/sell/edit/:id" element={<SellFormPage onNotify={notify} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <footer className="border-t border-borderSubtle bg-surface py-4 text-xs text-muted">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <span>UniCo · Nền tảng giao dịch 2hand, Dịch vụ HSSV &amp; DIY tích hợp bảo vệ KnosPay</span>
          {!isMobile && (
            <button
              type="button"
              onClick={() => {
                setWorkspaceMode(workspaceMode === 'buyer' ? 'seller' : 'buyer');
                if (location.pathname !== '/') navigate('/');
              }}
              className="font-medium text-ink hover:text-accent transition-colors duration-150 ease-unslop"
            >
              Chuyển sang {workspaceMode === 'buyer' ? 'Kênh người bán' : 'Trang khám phá'}
            </button>
          )}
        </div>
      </footer>

      <MobileBottomNav onOpenSell={openCreateSell} />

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
        onOpenAuth={() => navigate('/auth?tab=verify')}
        onOpenOrders={(orderId) =>
          navigate(orderId ? `/orders?orderId=${encodeURIComponent(orderId)}` : '/orders')
        }
        onNotify={notify}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`group-fade fixed z-50 flex items-start gap-3 rounded-xl border border-borderStrong bg-ink px-4 py-3 text-xs font-medium text-canvas shadow-[var(--shadow-float)] ${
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
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <UniCoShell />
    </StoreProvider>
  );
}
