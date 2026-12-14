import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import HomePage from './pages/HomePage';
import SellerDashboard from './pages/SellerDashboard';
import {
  ListingDetailModal,
  QuickChatModal,
  CartCheckoutModal,
  BuyerOrdersModal
} from './components/BuyerModals';
import { AuthVerifyModal, ListingFormModal } from './components/SellerModals';

function UniCoShell() {
  const { isMobile, workspaceMode, setWorkspaceMode, user, allListings } = useStore();

  const [selectedItemId, setSelectedItemId] = useState(null);
  const [selectedItemFallback, setSelectedItemFallback] = useState(null);
  const [chatListing, setChatListing] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [sellOpen, setSellOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return allListings.find((x) => x.id === selectedItemId) || selectedItemFallback;
  }, [allListings, selectedItemId, selectedItemFallback]);

  const notify = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  useEffect(() => {
    let pageTitle = workspaceMode === 'seller' ? 'Kênh người bán' : 'Trang chủ';
    if (chatListing) pageTitle = 'Nhắn tin';
    else if (sellOpen) pageTitle = editingListing ? 'Chỉnh sửa tin đăng' : 'Đăng bán';
    else if (authOpen) pageTitle = 'Xác thực HSSV';
    else if (cartOpen) pageTitle = 'Giỏ hàng';
    else if (ordersOpen) pageTitle = 'Đơn hàng';
    else if (selectedItem?.title) pageTitle = selectedItem.title;
    document.title = `${pageTitle} — UniCo`;
  }, [workspaceMode, chatListing, sellOpen, editingListing, authOpen, cartOpen, ordersOpen, selectedItem]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      if (chatListing) setChatListing(null);
      else if (sellOpen) {
        setSellOpen(false);
        setEditingListing(null);
      } else if (authOpen) setAuthOpen(false);
      else if (cartOpen) setCartOpen(false);
      else if (ordersOpen) setOrdersOpen(false);
      else if (selectedItemId) {
        setSelectedItemId(null);
        setSelectedItemFallback(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [chatListing, sellOpen, authOpen, cartOpen, ordersOpen, selectedItemId]);

  function openCreateSell() {
    if (!user?.verified) {
      notify('Tài khoản chưa xác thực HSSV chỉ được xem và mua đơn tối đa 200.000₫. Vui lòng xác thực để đăng bán');
      setAuthOpen(true);
      return;
    }
    setEditingListing(null);
    setSellOpen(true);
  }

  function openEditSell(item) {
    setEditingListing(item);
    setSellOpen(true);
  }

  return (
    <div className={`min-h-screen bg-canvas text-ink flex flex-col ${isMobile ? 'pb-20' : ''}`}>
      <Navbar
        onOpenAuth={() => setAuthOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      <main className="flex-1">
        {workspaceMode === 'buyer' ? (
          <HomePage
            onSelectListing={(item) => {
              setSelectedItemId(item?.id || null);
              setSelectedItemFallback(item || null);
            }}
            onOpenSell={openCreateSell}
            onNotify={notify}
          />
        ) : (
          <SellerDashboard
            onOpenSell={openCreateSell}
            onEditListing={openEditSell}
            onOpenAuth={() => setAuthOpen(true)}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-borderSubtle bg-surface py-4 text-xs text-muted">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <span>UniCo · Nền tảng giao dịch 2hand, Dịch vụ HSSV &amp; DIY tích hợp bảo vệ KnosPay</span>
          {!isMobile && (
            <button
              type="button"
              onClick={() => setWorkspaceMode(workspaceMode === 'buyer' ? 'seller' : 'buyer')}
              className="font-medium text-ink hover:text-accent transition-colors duration-150 ease-unslop"
            >
              Chuyển sang {workspaceMode === 'buyer' ? 'Kênh người bán' : 'Trang khám phá'}
            </button>
          )}
        </div>
      </footer>

      <MobileBottomNav
        ordersOpen={ordersOpen}
        sellOpen={sellOpen}
        onOpenOrders={() => setOrdersOpen(true)}
        onOpenSell={openCreateSell}
      />

      <ListingDetailModal
        item={selectedItem}
        onClose={() => {
          setSelectedItemId(null);
          setSelectedItemFallback(null);
        }}
        onOpenChat={(item) => setChatListing(item)}
        onNotify={notify}
      />

      <QuickChatModal
        listing={chatListing}
        onClose={() => setChatListing(null)}
        onNotify={notify}
      />

      <CartCheckoutModal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
        onNotify={notify}
      />

      <BuyerOrdersModal
        open={ordersOpen}
        onClose={() => setOrdersOpen(false)}
        onNotify={notify}
      />

      <AuthVerifyModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onNotify={notify}
      />

      <ListingFormModal
        open={sellOpen}
        editingItem={editingListing}
        onClose={() => {
          setSellOpen(false);
          setEditingListing(null);
        }}
        onOpenAuth={() => setAuthOpen(true)}
        onNotify={notify}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed z-50 flex items-start gap-3 rounded-xl border border-borderStrong bg-ink px-4 py-3 text-xs font-medium text-canvas shadow-[var(--shadow-float)] ${
            isMobile ? 'bottom-safe-offset left-3 right-3' : 'bottom-5 right-5 max-w-sm'
          }`}
        >
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#FBB040]" />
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
