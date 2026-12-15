import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Heart,
  Sun,
  Moon,
  ShieldCheck,
  Search,
  Package,
  MessageSquare,
  User,
  School,
  Store
} from 'lucide-react';
import UnicoLogo from './UnicoLogo';
import { useStore } from '../context/StoreContext';

export default function Navbar({ onOpenFavorites }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    viewport,
    isMobile,
    theme,
    toggleTheme,
    setWorkspaceMode,
    filters,
    setFilters,
    favoritesCount,
    orders,
    unreadMessagesCount,
    user,
    backendStatus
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
    if (!user?.name) return 'Đăng nhập / Đăng ký';
    if (viewport?.isCompactPhone) {
      const parts = user.name.trim().split(/\s+/);
      return parts[parts.length - 1];
    }
    return user.name;
  }, [user, viewport?.isCompactPhone]);

  const accountTarget = user ? '/profile' : '/auth';
  const isAccountActive = location.pathname === '/profile' || location.pathname === '/auth';
  const isSchoolsActive = location.pathname === '/schools' || location.pathname.startsWith('/campus/');
  const isSellerCenterActive = location.pathname === '/seller-center';
  const isOrdersActive = location.pathname === '/orders' || location.pathname.startsWith('/orders/');

  return (
    <header className="sticky top-0 z-30 border-b border-borderSubtle bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setWorkspaceMode('buyer');
              setFilters((f) => ({ ...f, type: 'all', category: 'all', q: '' }));
              if (location.pathname !== '/') navigate('/');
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
          <div className="input-shell flex h-9 flex-1 max-w-sm items-center gap-2 rounded-lg border border-borderSubtle bg-surfaceAlt px-3 transition-colors duration-150 ease-unslop focus-within:border-borderStrong">
            <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => {
                const val = e.target.value;
                setFilters((f) => ({ ...f, q: val }));
                setWorkspaceMode('buyer');
                if (location.pathname !== '/') navigate('/');
              }}
              placeholder="Tìm sách, slide, DIY hoặc trường"
              aria-label="Tìm kiếm tin đăng"
              className="w-full bg-transparent text-xs text-ink placeholder:text-muted"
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

          {!isMobile && (
            <button
              type="button"
              onClick={() => navigate('/schools')}
              aria-label="Khám phá theo trường"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
                isSchoolsActive
                  ? 'border-accent/40 bg-accentSoft text-accent'
                  : 'border-borderSubtle bg-surfaceAlt text-ink hover:border-borderStrong'
              }`}
            >
              <School className="h-4 w-4 text-secondary" strokeWidth={1.5} />
              <span className="hidden xl:inline">Trường</span>
            </button>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={() => navigate('/seller-center')}
              aria-label="Kênh người bán"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
                isSellerCenterActive
                  ? 'border-positive/40 bg-positiveSoft text-positive'
                  : 'border-borderSubtle bg-surfaceAlt text-ink hover:border-borderStrong'
              }`}
            >
              <Store className="h-4 w-4 text-secondary" strokeWidth={1.5} />
              <span className="hidden xl:inline">Kênh bán</span>
            </button>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={() => navigate('/messages')}
              aria-label="Hộp thư tin nhắn"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
                location.pathname === '/messages'
                  ? 'border-accent/40 bg-accentSoft text-accent'
                  : 'border-borderSubtle bg-surfaceAlt text-ink hover:border-borderStrong'
              }`}
            >
              <MessageSquare className="h-4 w-4 text-secondary" strokeWidth={1.5} />
              <span className="hidden lg:inline">Tin nhắn</span>
              {unreadMessagesCount > 0 && (
                <span className="rounded-full bg-accent px-1.5 py-0.2 font-mono text-[11px] tabular-nums text-white">
                  {unreadMessagesCount}
                </span>
              )}
            </button>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={() => navigate('/orders')}
              aria-label="Đơn hàng của tôi"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
                isOrdersActive
                  ? 'border-accent/40 bg-accentSoft text-accent'
                  : 'border-borderSubtle bg-surfaceAlt text-ink hover:border-borderStrong'
              }`}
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
            onClick={() => navigate(accountTarget)}
            aria-label={user ? 'Hồ sơ cá nhân' : 'Đăng nhập hoặc đăng ký tài khoản'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
              isVerified
                ? 'border-positive/30 bg-positiveSoft text-positive hover:border-positive/50'
                : isAccountActive
                  ? 'border-accent/40 bg-accentSoft text-accent'
                  : 'border-borderSubtle bg-surfaceAlt text-ink hover:border-borderStrong'
            }`}
          >
            {isVerified ? (
              <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            ) : (
              <User className="h-4 w-4 shrink-0 text-secondary" strokeWidth={1.5} />
            )}
            <span className="max-w-[96px] sm:max-w-[150px] truncate">
              {displayUserLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenFavorites}
            aria-label="Sản phẩm đã tim"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surfaceAlt px-2.5 text-xs font-medium text-ink hover:border-borderStrong transition-colors duration-150 ease-unslop"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                favoritesCount > 0 ? 'fill-rose-500 text-rose-500' : 'text-secondary'
              }`}
              strokeWidth={1.75}
            />
            {favoritesCount > 0 && (
              <span className="font-mono text-xs tabular-nums text-ink">
                {favoritesCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
