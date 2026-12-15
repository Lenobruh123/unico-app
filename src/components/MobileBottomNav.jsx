import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, MessageSquare, Package, PlusCircle, Store } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function MobileBottomNav({ onOpenSell }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isMobile,
    workspaceMode,
    setWorkspaceMode,
    orders,
    unreadMessagesCount,
    user,
    allListings
  } = useStore();

  const activeBuyerOrdersCount = useMemo(() => {
    const currentBuyerId = user?.id || 'guest';
    return orders.filter(
      (ord) =>
        (ord.buyerId || 'guest') === currentBuyerId &&
        ord.status !== 'completed' &&
        ord.status !== 'cancelled'
    ).length;
  }, [orders, user]);

  const activeSellerOrdersCount = useMemo(() => {
    if (!user?.verified) return 0;
    const myListingIds = new Set(
      allListings.filter((item) => item.sellerId === user.id).map((item) => item.id)
    );
    return orders.filter((ord) => {
      const belongsToSeller =
        (Array.isArray(ord.sellerIds) && ord.sellerIds.includes(user.id)) ||
        (ord.items || []).some((it) => it.sellerId === user.id || myListingIds.has(it.id));
      return belongsToSeller && ord.status !== 'completed' && ord.status !== 'cancelled';
    }).length;
  }, [orders, user, allListings]);

  if (!isMobile) return null;

  const isHomeRoute = location.pathname === '/';
  const isMessagesRoute = location.pathname === '/messages';
  const isOrdersRoute = location.pathname === '/orders';
  const isSellRoute = location.pathname.startsWith('/sell/');

  const isExploreActive = isHomeRoute && workspaceMode === 'buyer';
  const isMessagesActive = isMessagesRoute;
  const isOrdersActive = isOrdersRoute;
  const isSellActive = isSellRoute;
  const isSellerActive = isHomeRoute && workspaceMode === 'seller';

  function scrollToTop() {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <nav
      aria-label="Điều hướng di động UniCo"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-borderSubtle bg-surface/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 gap-0.5 px-1.5 pt-1.5">
        <button
          type="button"
          onClick={() => {
            setWorkspaceMode('buyer');
            if (!isHomeRoute) navigate('/');
            scrollToTop();
          }}
          className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium transition-colors duration-150 ease-unslop ${
            isExploreActive
              ? 'bg-accentSoft text-accent'
              : 'text-secondary hover:text-ink'
          }`}
        >
          <Compass className="h-5 w-5" strokeWidth={isExploreActive ? 2 : 1.6} />
          <span>Khám phá</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isMessagesRoute) navigate('/messages');
            scrollToTop();
          }}
          className={`relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium transition-colors duration-150 ease-unslop ${
            isMessagesActive
              ? 'bg-accentSoft text-accent'
              : 'text-secondary hover:text-ink'
          }`}
        >
          <span className="relative inline-flex">
            <MessageSquare className="h-5 w-5" strokeWidth={isMessagesActive ? 2 : 1.6} />
            {unreadMessagesCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-medium tabular-nums text-white">
                {unreadMessagesCount}
              </span>
            )}
          </span>
          <span>Tin nhắn</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isOrdersRoute) navigate('/orders');
            scrollToTop();
          }}
          className={`relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors duration-150 ease-unslop ${
            isOrdersActive
              ? 'bg-accentSoft text-accent'
              : 'text-secondary hover:text-ink'
          }`}
        >
          <span className="relative inline-flex">
            <Package className="h-5 w-5" strokeWidth={isOrdersActive ? 2 : 1.6} />
            {activeBuyerOrdersCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-medium tabular-nums text-white">
                {activeBuyerOrdersCount}
              </span>
            )}
          </span>
          <span>Đơn mua</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (onOpenSell) onOpenSell();
            else navigate('/sell/new');
            scrollToTop();
          }}
          className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors duration-150 ease-unslop ${
            isSellActive
              ? 'bg-accentSoft text-accent'
              : 'text-secondary hover:text-ink'
          }`}
        >
          <PlusCircle className="h-5 w-5 text-accent" strokeWidth={1.8} />
          <span className="text-ink">Đăng bán</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setWorkspaceMode('seller');
            if (!isHomeRoute) navigate('/');
            scrollToTop();
          }}
          className={`relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors duration-150 ease-unslop ${
            isSellerActive
              ? 'bg-accentSoft text-accent'
              : 'text-secondary hover:text-ink'
          }`}
        >
          <span className="relative inline-flex">
            <Store className="h-5 w-5" strokeWidth={isSellerActive ? 2 : 1.6} />
            {activeSellerOrdersCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-positive px-1 font-mono text-[10px] font-medium tabular-nums text-white">
                {activeSellerOrdersCount}
              </span>
            )}
          </span>
          <span>Kênh bán</span>
        </button>
      </div>
    </nav>
  );
}
