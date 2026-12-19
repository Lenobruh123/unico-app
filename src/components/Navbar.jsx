import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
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
import { DissolveInput } from './MotionPrimitives';
import SqueezePillNav from './SqueezePillNav';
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
    isAuthenticated,
    backendStatus
  } = useStore();

  const isVerified = Boolean(user?.verified);

  const activeOrdersCount = useMemo(() => {
    if (!isAuthenticated || !user?.id) return 0;
    return orders.filter(
      (ord) =>
        ord.buyerId === user.id &&
        ord.status !== 'completed' &&
        ord.status !== 'cancelled'
    ).length;
  }, [orders, user, isAuthenticated]);

  const displayUserLabel = useMemo(() => {
    if (!user?.name) return 'Đăng nhập';
    const parts = user.name.trim().split(/\s+/);
    if (viewport?.isCompactPhone) {
      return parts[parts.length - 1];
    }
    return parts.length > 2 ? parts.slice(-2).join(' ') : user.name;
  }, [user, viewport?.isCompactPhone]);

  const accountTarget = user ? '/profile' : '/auth';
  const isAccountActive = location.pathname === '/profile' || location.pathname === '/auth';
  const isSchoolsActive = location.pathname === '/schools' || location.pathname.startsWith('/campus/');
  const isSellerCenterActive =
    location.pathname === '/seller-center' || location.pathname.startsWith('/sell/');
  const isMessagesActive = location.pathname === '/messages';
  const isOrdersActive = location.pathname === '/orders' || location.pathname.startsWith('/orders/');
  const isExploreActive =
    location.pathname === '/' || location.pathname.startsWith('/listing/');

  const activeDesktopNavId = isSchoolsActive
    ? 'schools'
    : isSellerCenterActive
      ? 'seller'
      : isMessagesActive
        ? 'messages'
        : isOrdersActive
          ? 'orders'
          : isAccountActive
            ? 'account'
            : isExploreActive
              ? 'home'
              : null;

  const desktopNavItems = useMemo(() => {
    const items = [
      {
        id: 'home',
        label: 'Khám phá',
        icon: Compass,
        ariaLabel: 'Trang chủ UniCo',
        onClick: () => {
          setWorkspaceMode('buyer');
          if (location.pathname !== '/') navigate('/');
        }
      },
      {
        id: 'schools',
        label: 'Trường',
        icon: School,
        ariaLabel: 'Khám phá theo trường',
        onClick: () => navigate('/schools')
      }
    ];

    if (isAuthenticated) {
      items.push(
        {
          id: 'seller',
          label: 'Kênh bán',
          icon: Store,
          ariaLabel: 'Kênh người bán',
          onClick: () => navigate('/seller-center')
        },
        {
          id: 'messages',
          label: 'Tin nhắn',
          icon: MessageSquare,
          badge: unreadMessagesCount,
          ariaLabel: 'Hộp thư tin nhắn',
          onClick: () => navigate('/messages')
        },
        {
          id: 'orders',
          label: 'Đơn mua',
          icon: Package,
          badge: activeOrdersCount,
          ariaLabel: 'Đơn hàng của tôi',
          onClick: () => navigate('/orders')
        }
      );
    }

    items.push({
      id: 'account',
      label: displayUserLabel,
      icon: isVerified ? ShieldCheck : User,
      iconClassName: isVerified ? 'text-positive' : '',
      ariaLabel: user ? 'Hồ sơ cá nhân' : 'Đăng nhập hoặc đăng ký tài khoản',
      onClick: () => navigate(accountTarget)
    });

    return items;
  }, [
    isAuthenticated,
    setWorkspaceMode,
    location.pathname,
    navigate,
    unreadMessagesCount,
    activeOrdersCount,
    displayUserLabel,
    isVerified,
    user,
    accountTarget
  ]);

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md shadow-[var(--shadow-sm)]">
      <div className="mx-auto flex max-w-6xl 3xl:max-w-[90rem] 4xl:max-w-[96rem] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 3xl:px-8 py-2.5 sm:py-3">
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
              className="h-[1.35rem] sm:h-7"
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
          <DissolveInput
            value={filters.q}
            onChange={(e) => {
              const val = e.target.value;
              setFilters((f) => ({ ...f, q: val }));
              setWorkspaceMode('buyer');
              if (location.pathname !== '/') navigate('/');
            }}
            onClear={() => setFilters((f) => ({ ...f, q: '' }))}
            placeholder="Tìm sách, slide, DIY hoặc trường"
            ariaLabel="Tìm kiếm tin đăng"
            leftIcon={<Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />}
            shellClassName="h-9 flex-1 max-w-md md:max-w-lg lg:max-w-xl xl:max-w-2xl mx-2 lg:mx-4 rounded-full bg-surfaceAlt px-4 transition-colors duration-150 ease-unslop focus-within:bg-accentSoft"
            inputClassName="text-xs text-ink placeholder:text-muted"
          />
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          {!isMobile && (
            <SqueezePillNav
              items={desktopNavItems}
              activeId={activeDesktopNavId}
              followHover
              layoutGroupId="desktop-squeeze-nav"
              size="sm"
              ariaLabel="Điều hướng chính UniCo"
            />
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Đổi giao diện sáng tối"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surfaceAlt text-secondary hover:bg-accentSoft hover:text-ink transition-colors duration-150 ease-unslop"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={() => navigate(accountTarget)}
              aria-label={user ? 'Hồ sơ cá nhân' : 'Đăng nhập hoặc đăng ký tài khoản'}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
                isVerified
                  ? 'bg-positiveSoft text-positive hover:opacity-90'
                  : isAccountActive
                    ? 'bg-accentSoft text-accent'
                    : 'bg-surfaceAlt text-ink hover:bg-accentSoft'
              }`}
            >
              {isVerified ? (
                <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              ) : (
                <User className="h-4 w-4 shrink-0 text-secondary" strokeWidth={1.5} />
              )}
              <span className="max-w-[5.25rem] truncate">
                {displayUserLabel}
              </span>
            </button>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={onOpenFavorites}
              aria-label="Sản phẩm đã tim"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surfaceAlt px-2.5 sm:px-3 text-xs font-medium text-ink hover:bg-accentSoft transition-colors duration-150 ease-unslop"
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
          )}
        </div>
      </div>
    </header>
  );
}
