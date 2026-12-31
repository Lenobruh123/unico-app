import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  GraduationCap,
  Store,
  MessageSquare,
  Package,
  ShieldCheck,
  HelpCircle,
  Scale,
  User,
  Plus,
  LayoutDashboard,
  Users,
  ClipboardList,
  UserCheck,
  FileSearch,
  ArrowLeftRight,
  X
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function LeftSidebar({ onOpenSell, navbarHidden = false, variant = 'inline', onCloseDrawer }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    isAuthenticated,
    isAdminAccount,
    isAdminModeActive,
    setAdminMode,
    orders,
    unreadMessagesCount,
    allListings,
    setWorkspaceMode,
    setFilters
  } = useStore();

  const activeOrdersCount = useMemo(() => {
    if (!isAuthenticated || !user?.id) return 0;
    return orders.filter(
      (o) =>
        o.buyerId === user.id &&
        ['awaiting_payment', 'confirmed_pickup', 'escrow_holding', 'delivered', 'disputed'].includes(o.status)
    ).length;
  }, [isAuthenticated, user, orders]);

  const sellerPendingCount = useMemo(() => {
    if (!isAuthenticated || !user?.id || !user?.verified) return 0;
    const myListingIds = new Set(allListings.filter((l) => l.sellerId === user.id).map((l) => l.id));
    return orders.filter((o) => {
      const isMine = Array.isArray(o.sellerIds) && o.sellerIds.length > 0
        ? o.sellerIds.includes(user.id)
        : (o.items || []).some((it) => it.sellerId === user.id || myListingIds.has(it.id));
      return isMine && ['escrow_holding', 'confirmed_pickup', 'disputed'].includes(o.status);
    }).length;
  }, [isAuthenticated, user, orders, allListings]);

  const disputedCount = useMemo(
    () => orders.filter((o) => o.status === 'disputed').length,
    [orders]
  );

  const messageCount = isAuthenticated ? unreadMessagesCount : 0;

  const path = location.pathname;
  const currentAdminTab = new URLSearchParams(location.search).get('tab') || 'overview';

  const adminNavGroups = [
    {
      title: 'Điều hành toàn sàn',
      items: [
        {
          id: 'admin-overview',
          label: 'Tổng quan toàn sàn',
          icon: LayoutDashboard,
          active: path === '/admin' && currentAdminTab === 'overview',
          onClick: () => navigate('/admin?tab=overview')
        },
        {
          id: 'admin-users',
          label: 'Quản lý người dùng',
          icon: Users,
          active: path === '/admin' && currentAdminTab === 'users',
          onClick: () => navigate('/admin?tab=users')
        },
        {
          id: 'admin-orders',
          label: 'Đơn hàng toàn sàn',
          icon: ClipboardList,
          badge: orders.length > 0 ? orders.length : null,
          active: path === '/admin' && currentAdminTab === 'orders',
          onClick: () => navigate('/admin?tab=orders')
        }
      ]
    },
    {
      title: 'Kiểm duyệt & An toàn',
      items: [
        {
          id: 'admin-disputes',
          label: 'Trọng tài KnosPay',
          icon: Scale,
          badge: disputedCount > 0 ? disputedCount : null,
          active: path === '/admin' && currentAdminTab === 'disputes',
          onClick: () => navigate('/admin?tab=disputes')
        },
        {
          id: 'admin-ekyc',
          label: 'Duyệt thẻ eKYC',
          icon: UserCheck,
          active: path === '/admin' && currentAdminTab === 'ekyc',
          onClick: () => navigate('/admin?tab=ekyc')
        },
        {
          id: 'admin-listings',
          label: 'Kiểm duyệt tin đăng',
          icon: FileSearch,
          active: path === '/admin' && currentAdminTab === 'listings',
          onClick: () => navigate('/admin?tab=listings')
        }
      ]
    }
  ];

  const userNavGroups = [
    {
      title: 'Khám phá',
      items: [
        {
          id: 'home',
          label: 'Khám phá chợ',
          icon: Compass,
          active: path === '/' || path.startsWith('/listing/'),
          onClick: () => {
            setWorkspaceMode('buyer');
            setFilters((f) => ({ ...f, type: 'all', category: 'all' }));
            navigate('/');
          }
        },
        {
          id: 'schools',
          label: 'Mạng lưới trường',
          icon: GraduationCap,
          active: path === '/schools' || path.startsWith('/campus/'),
          onClick: () => navigate('/schools')
        }
      ]
    },
    {
      title: 'Giao dịch',
      items: [
        {
          id: 'orders',
          label: 'Đơn mua của tôi',
          icon: Package,
          badge: activeOrdersCount > 0 ? activeOrdersCount : null,
          active: path === '/orders' || path.startsWith('/orders/'),
          onClick: () => navigate('/orders')
        },
        {
          id: 'seller',
          label: 'Kênh người bán',
          icon: Store,
          badge: sellerPendingCount > 0 ? sellerPendingCount : null,
          active: path === '/seller-center' || path.startsWith('/sell/'),
          onClick: () => {
            setWorkspaceMode('seller');
            navigate('/seller-center');
          }
        },
        {
          id: 'messages',
          label: 'Hộp thư tin nhắn',
          icon: MessageSquare,
          badge: messageCount > 0 ? (messageCount > 9 ? '9+' : messageCount) : null,
          active: path === '/messages',
          onClick: () => navigate('/messages')
        }
      ]
    },
    {
      title: 'Tài khoản & Hỗ trợ',
      items: [
        {
          id: 'profile',
          label: isAuthenticated ? 'Hồ sơ cá nhân' : 'Đăng nhập / Đăng ký',
          icon: User,
          active: path === '/profile' || path === '/auth',
          onClick: () => navigate(isAuthenticated ? '/profile' : '/auth')
        },
        {
          id: 'knospay',
          label: 'An toàn KnosPay',
          icon: ShieldCheck,
          active: path === '/knospay',
          onClick: () => navigate('/knospay')
        },
        {
          id: 'help',
          label: 'Quy định & Trợ giúp',
          icon: HelpCircle,
          active: path === '/help',
          onClick: () => navigate('/help')
        }
      ]
    }
  ];

  const navGroups = isAdminModeActive ? adminNavGroups : userNavGroups;

  const isDrawer = variant === 'drawer';
  const handleAction = (fn) => () => {
    fn?.();
    if (isDrawer) onCloseDrawer?.();
  };

  return (
    <aside
      aria-label={isAdminModeActive ? 'Điều hướng Quản trị Admin' : 'Điều hướng chính'}
      className={
        isDrawer
          ? 'flex h-full w-[264px] max-w-[85vw] flex-col bg-canvas p-4 shadow-[var(--shadow-float)]'
          : `hidden lg:flex sticky self-start w-[224px] shrink-0 flex-col transition-[top] duration-200 ease-out ${navbarHidden ? 'top-4' : 'top-[72px]'}`
      }
    >
      {isDrawer && (
        <div className="mb-3 flex items-center justify-between px-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">Mục lục UniCo</span>
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Đóng mục lục"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surfaceAlt text-secondary hover:text-ink transition-colors"
          >
            <X className="h-4 w-4" strokeWidth={1.7} />
          </button>
        </div>
      )}
      <div
        className={`flex flex-col justify-between gap-4 overflow-y-auto no-scrollbar pb-4 ${
          isDrawer
            ? 'flex-1'
            : navbarHidden
              ? 'max-h-[calc(100svh-32px)]'
              : 'max-h-[calc(100svh-88px)]'
        }`}
      >
        <div className="space-y-4">
          {isAdminModeActive ? (
            <div className="rounded-2xl bg-surface/95 p-3 shadow-[var(--shadow-sm)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-positive">
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>UniCo Admin</span>
                </span>
                <span className="rounded-md bg-positiveSoft px-1.5 py-0.5 text-[10px] font-semibold text-positive">
                  Live
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAdminMode('user');
                  navigate('/');
                  if (variant === 'drawer' && onCloseDrawer) onCloseDrawer();
                }}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-surfaceAlt px-3 text-xs font-medium text-ink hover:bg-accentSoft transition-colors"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>Về Người mua / bán</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAction(onOpenSell)}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3.5 text-xs font-medium text-white shadow-[var(--shadow-sm)] hover:bg-accentHover dark:bg-ink dark:text-canvas dark:hover:bg-ink/90 transition-colors duration-150 ease-unslop active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>Đăng tin bán mới</span>
            </button>
          )}

          <nav className="rounded-2xl bg-surface/95 p-2.5 shadow-[var(--shadow-sm)] space-y-4">
            {navGroups.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={handleAction(item.onClick)}
                      aria-current={item.active ? 'page' : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors duration-150 ${item.active
                        ? 'bg-ink text-canvas shadow-[var(--shadow-sm)]'
                        : 'text-secondary hover:bg-surfaceAlt/80 hover:text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={item.active ? 2 : 1.7} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== null && item.badge !== undefined && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${item.active
                            ? 'bg-canvas/20 text-canvas'
                            : 'bg-surfaceAlt text-ink'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Compact User Card */}
        <button
          type="button"
          onClick={() => {
            navigate(isAuthenticated ? '/profile' : '/auth');
            if (variant === 'drawer' && onCloseDrawer) onCloseDrawer();
          }}
          className="w-full rounded-2xl bg-surface/95 p-3 text-left shadow-[var(--shadow-sm)] hover:bg-surfaceAlt/60 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-semibold text-xs ${isAdminAccount
                ? 'bg-dangerSoft text-danger'
                : user?.verified
                  ? 'bg-positiveSoft text-positive'
                  : 'bg-surfaceAlt text-secondary'
              }`}
            >
              {user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-ink">
                {isAuthenticated ? user?.name : 'Khách tham quan'}
              </div>
              <div className="truncate text-[11px] text-muted">
                {isAuthenticated
                  ? isAdminAccount
                    ? isAdminModeActive
                      ? 'Đang ở chế độ Admin'
                      : 'Admin · Chế độ Mua/bán'
                    : user?.verified
                      ? `Đã xác thực · ${user?.school || 'HSSV'}`
                      : 'Chưa xác thực HSSV'
                  : 'Đăng nhập để mua bán'}
              </div>
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}
