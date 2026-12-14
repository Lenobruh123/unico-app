import { useMemo } from 'react';
import { ShoppingBag, Sun, Moon, ShieldCheck, Search, Package } from 'lucide-react';
import UnicoLogo from './UnicoLogo';
import { useStore } from '../context/StoreContext';

export default function Navbar({ onOpenAuth, onOpenCart, onOpenOrders }) {
  const {
    viewport,
    isMobile,
    theme,
    toggleTheme,
    workspaceMode,
    setWorkspaceMode,
    filters,
    setFilters,
    cartCount,
    orders,
    user,
    backendStatus,
    backendOnline
  } = useStore();

  const isVerified = Boolean(user?.verified);

  const activeOrdersCount = useMemo(() => {
    const currentBuyerId = user?.id || 'guest';
    return orders.filter(
      (ord) =>
        (ord.buyerId || 'guest') === currentBuyerId &&
        ord.status !== 'completed' &&
        ord.status !== 'cancelled'
    ).length;
  }, [orders, user]);

  const displayUserLabel = useMemo(() => {
    if (!user?.name) return 'Xác thực HSSV';
    if (viewport?.isCompactPhone) {
      const parts = user.name.trim().split(/\s+/);
      return parts[parts.length - 1];
    }
    return user.name;
  }, [user, viewport?.isCompactPhone]);

  return (
    <header className="sticky top-0 z-30 border-b border-borderSubtle bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setWorkspaceMode('buyer');
              setFilters((f) => ({ ...f, type: 'all', category: 'all', q: '' }));
            }}
            className="inline-flex min-h-[36px] items-center py-0.5 text-ink"
          >
            <UnicoLogo
              variant={viewport?.isCompactPhone ? 'mark' : 'full'}
              className="h-6 sm:h-7"
            />
          </button>
          <span
            title={
              backendStatus === 'online'
                ? 'Đã kết nối máy chủ UniCo & Supabase'
                : backendStatus === 'connecting'
                  ? 'Đang đánh thức máy chủ Render (có thể mất 15-30 giây)...'
                  : 'Đang chạy dữ liệu Demo cục bộ'
            }
            className="inline-flex items-center gap-1.5 font-mono text-[11px] sm:text-xs text-muted"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                backendStatus === 'online'
                  ? 'bg-positive'
                  : backendStatus === 'connecting'
                    ? 'bg-warning animate-pulse'
                    : 'bg-accent'
              }`}
            />
            <span className="hidden sm:inline">
              {backendStatus === 'online' ? 'API' : backendStatus === 'connecting' ? 'Đang nối...' : 'Demo'}
            </span>
          </span>
        </div>

        {!isMobile && (
          <div className="flex h-9 flex-1 max-w-md items-center gap-2 rounded-lg border border-borderSubtle bg-surfaceAlt px-3">
            <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => {
                const val = e.target.value;
                setFilters((f) => ({ ...f, q: val }));
                if (workspaceMode !== 'buyer') setWorkspaceMode('buyer');
              }}
              placeholder="Tìm sách, slide, DIY hoặc trường"
              className="w-full bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
            />
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Đổi giao diện sáng tối"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-borderSubtle bg-surfaceAlt text-secondary hover:border-borderStrong hover:text-ink transition-colors duration-150 ease-unslop"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>

          {!isMobile && onOpenOrders && (
            <button
              type="button"
              onClick={onOpenOrders}
              aria-label="Đơn hàng của tôi"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surfaceAlt px-2.5 text-xs font-medium text-ink hover:border-borderStrong transition-colors duration-150 ease-unslop"
            >
              <Package className="h-4 w-4 text-secondary" strokeWidth={1.5} />
              <span className="hidden lg:inline">Đơn mua</span>
              {activeOrdersCount > 0 && (
                <span className="rounded-full bg-accentSoft px-1.5 py-0.2 font-mono text-[11px] tabular-nums text-accent">
                  {activeOrdersCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAuth}
            aria-label="Tài khoản HSSV"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
              isVerified
                ? 'border-positive/30 bg-positiveSoft text-positive hover:border-positive/50'
                : 'border-borderSubtle bg-surfaceAlt text-ink hover:border-borderStrong'
            }`}
          >
            {isVerified && <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.5} />}
            <span className="max-w-[96px] sm:max-w-[180px] truncate">
              {displayUserLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Mở giỏ hàng"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surfaceAlt px-2.5 text-xs font-medium text-ink hover:border-borderStrong transition-colors duration-150 ease-unslop"
          >
            <ShoppingBag className="h-4 w-4 text-secondary" strokeWidth={1.5} />
            {cartCount > 0 && (
              <span className="font-mono text-xs tabular-nums text-ink">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
