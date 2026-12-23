import SearchBarWithDropdown from './SearchBarWithDropdown';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  Store,
  LayoutDashboard,
  LogOut,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import UnicoLogo from './UnicoLogo';
import { DissolveInput } from './MotionPrimitives';
import SqueezePillNav from './SqueezePillNav';
import NotificationBell from './NotificationBell';
import { useStore } from '../context/StoreContext';

export default function Navbar({ onOpenFavorites, sidebarOpen = true, onToggleSidebar, navbarHidden = false }) {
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
    isAdminAccount,
    isAdminModeActive,
    setAdminMode,
    logoutUser
  } = useStore();

  const isVerified = Boolean(user?.verified);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onDocClick = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [accountMenuOpen]);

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

  const shouldHideHeader = navbarHidden && !accountMenuOpen;

  return (
    <header
      className={`sticky top-0 z-30 bg-surface/95 backdrop-blur-md shadow-[var(--shadow-sm)] transition-transform duration-200 ease-out will-change-transform ${
        shouldHideHeader ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
    >
      <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 lg:px-6 py-2.5 sm:py-3">
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? 'Thu gọn mục lục bên trái' : 'Mở mục lục bên trái'}
              title={sidebarOpen ? 'Thu gọn mục lục' : 'Mở mục lục'}
              className="hidden lg:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surfaceAlt text-secondary hover:bg-accentSoft hover:text-ink transition-colors duration-150 ease-unslop"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>
          )}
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
        </div>

        {!isMobile && (
          <SearchBarWithDropdown
            variant="desktop"
            wrapperClassName="flex-1 max-w-md md:max-w-lg lg:max-w-xl xl:max-w-2xl mx-2 lg:mx-4"
            placeholder="Tìm sách, slide, DIY hoặc trường"
          />
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          {!isMobile && (
            <div className="hidden md:flex lg:hidden">
              <SqueezePillNav
                items={desktopNavItems}
                activeId={activeDesktopNavId}
                followHover
                layoutGroupId="desktop-squeeze-nav"
                size="sm"
                ariaLabel="Điều hướng chính UniCo"
              />
            </div>
          )}

          <NotificationBell />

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

          <div ref={accountMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                if (isAdminAccount) setAccountMenuOpen((o) => !o);
                else navigate(accountTarget);
              }}
              aria-label={user ? 'Tài khoản cá nhân' : 'Đăng nhập hoặc đăng ký tài khoản'}
              className={`inline-flex md:hidden lg:inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
                isAdminAccount
                  ? isAdminModeActive
                    ? 'bg-ink text-canvas'
                    : 'bg-dangerSoft text-danger hover:opacity-90'
                  : isVerified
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
              <span className="max-w-[5.75rem] truncate">
                {isAdminAccount && isAdminModeActive ? 'Admin' : displayUserLabel}
              </span>
              {isAdminAccount && <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />}
            </button>

            {isAdminAccount && accountMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-surface p-2 shadow-[var(--shadow-float)] z-50 space-y-1">
                <div className="px-2.5 py-1.5 border-b border-surfaceAlt">
                  <div className="text-xs font-semibold text-ink truncate">{user?.name}</div>
                  <div className="text-[11px] text-muted truncate">{user?.contact}</div>
                </div>
                <div className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Chuyển chế độ
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAdminMode('user');
                    setAccountMenuOpen(false);
                    navigate('/');
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${!isAdminModeActive ? 'bg-ink text-canvas' : 'text-secondary hover:bg-surfaceAlt hover:text-ink'}`}
                >
                  <span className="flex items-center gap-2">
                    <Store className="h-3.5 w-3.5" />
                    <span>Người mua / bán</span>
                  </span>
                  {!isAdminModeActive && <span className="text-[10px]">Đang bật</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminMode('admin');
                    setAccountMenuOpen(false);
                    navigate('/admin?tab=overview');
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${isAdminModeActive ? 'bg-ink text-canvas' : 'text-secondary hover:bg-surfaceAlt hover:text-ink'}`}
                >
                  <span className="flex items-center gap-2">
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    <span>Quản trị Admin</span>
                  </span>
                  {isAdminModeActive && <span className="text-[10px]">Đang bật</span>}
                </button>
                <div className="pt-1 border-t border-surfaceAlt space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-secondary hover:bg-surfaceAlt hover:text-ink"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Hồ sơ cá nhân</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setAdminMode('user');
                      logoutUser();
                      navigate('/auth');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-danger hover:bg-dangerSoft/60"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}
          </div>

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
