import { useMemo } from 'react';
import { Compass, Package, PlusCircle, Store } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function MobileBottomNav({
  ordersOpen,
  sellOpen,
  onOpenOrders,
  onOpenSell
}) {
  const {
    isMobile,
    workspaceMode,
    setWorkspaceMode,
    orders,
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

  const isExploreActive = workspaceMode === 'buyer' && !ordersOpen && !sellOpen;
  const isSellerActive = workspaceMode === 'seller' && !ordersOpen && !sellOpen;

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
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2 pt-1.5">
        <button
          type="button"
          onClick={() => {
            setWorkspaceMode('buyer');
            scrollToTop();
          }}
          className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors duration-150 ease-unslop ${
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
          onClick={onOpenOrders}
          className={`relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors duration-150 ease-unslop ${
            ordersOpen
              ? 'bg-accentSoft text-accent'
              : 'text-secondary hover:text-ink'
          }`}
        >
          <span className="relative inline-flex">
            <Package className="h-5 w-5" strokeWidth={ordersOpen ? 2 : 1.6} />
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
          onClick={onOpenSell}
          className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors duration-150 ease-unslop ${
            sellOpen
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
