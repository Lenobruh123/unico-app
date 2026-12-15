import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, LogIn, MessageSquare, Package, PlusCircle, School, Store } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SqueezePillNav from './SqueezePillNav';

export default function MobileBottomNav({ onOpenSell }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isMobile,
    setWorkspaceMode,
    orders,
    unreadMessagesCount,
    user,
    isAuthenticated,
    allListings
  } = useStore();

  const activeBuyerOrdersCount = useMemo(() => {
    if (!isAuthenticated || !user?.id) return 0;
    return orders.filter(
      (ord) =>
        ord.buyerId === user.id &&
        ord.status !== 'completed' &&
        ord.status !== 'cancelled'
    ).length;
  }, [orders, user, isAuthenticated]);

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

  const isSchoolsActive =
    location.pathname === '/schools' || location.pathname.startsWith('/campus/');
  const isAuthActive = location.pathname === '/auth';
  const isExploreActive =
    location.pathname === '/' ||
    isSchoolsActive ||
    location.pathname.startsWith('/listing/');
  const isMessagesActive = location.pathname === '/messages';
  const isOrdersActive = location.pathname === '/orders' || location.pathname.startsWith('/orders/');
  const isSellActive = location.pathname.startsWith('/sell/');
  const isSellerActive = location.pathname === '/seller-center';

  const activeMobileId = !isAuthenticated
    ? isSchoolsActive
      ? 'schools'
      : isAuthActive
        ? 'auth'
        : 'explore'
    : isMessagesActive
      ? 'messages'
      : isOrdersActive
        ? 'orders'
        : isSellActive
          ? 'sell'
          : isSellerActive
            ? 'seller'
            : isExploreActive
              ? 'explore'
              : 'explore';

  function scrollToTop() {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const mobileItems = useMemo(() => {
    if (!isAuthenticated) {
      return [
        {
          id: 'explore',
          label: 'Khám phá',
          icon: Compass,
          ariaLabel: 'Khám phá chợ UniCo',
          onClick: () => {
            setWorkspaceMode('buyer');
            if (location.pathname !== '/') navigate('/');
            scrollToTop();
          }
        },
        {
          id: 'schools',
          label: 'Trường',
          icon: School,
          ariaLabel: 'Khám phá theo trường',
          onClick: () => {
            if (!isSchoolsActive) navigate('/schools');
            scrollToTop();
          }
        },
        {
          id: 'auth',
          label: 'Đăng nhập',
          icon: LogIn,
          ariaLabel: 'Đăng nhập tài khoản',
          onClick: () => {
            if (!isAuthActive) navigate('/auth');
            scrollToTop();
          }
        }
      ];
    }

    return [
      {
        id: 'explore',
        label: 'Khám phá',
        icon: Compass,
        ariaLabel: 'Khám phá chợ UniCo',
        onClick: () => {
          setWorkspaceMode('buyer');
          if (location.pathname !== '/') navigate('/');
          scrollToTop();
        }
      },
      {
        id: 'messages',
        label: 'Tin nhắn',
        icon: MessageSquare,
        badge: unreadMessagesCount,
        ariaLabel: 'Hộp thư tin nhắn',
        onClick: () => {
          if (!isMessagesActive) navigate('/messages');
          scrollToTop();
        }
      },
      {
        id: 'orders',
        label: 'Đơn mua',
        icon: Package,
        badge: activeBuyerOrdersCount,
        ariaLabel: 'Đơn hàng của tôi',
        onClick: () => {
          if (location.pathname !== '/orders') navigate('/orders');
          scrollToTop();
        }
      },
      {
        id: 'sell',
        label: 'Đăng bán',
        icon: PlusCircle,
        ariaLabel: 'Đăng bán tin mới',
        onClick: () => {
          if (onOpenSell) onOpenSell();
          else navigate('/sell/new');
          scrollToTop();
        }
      },
      {
        id: 'seller',
        label: 'Kênh bán',
        icon: Store,
        badge: activeSellerOrdersCount,
        badgeTone: 'positive',
        ariaLabel: 'Kênh người bán',
        onClick: () => {
          setWorkspaceMode('seller');
          if (!isSellerActive) navigate('/seller-center');
          scrollToTop();
        }
      }
    ];
  }, [
    isAuthenticated,
    isSchoolsActive,
    isAuthActive,
    setWorkspaceMode,
    location.pathname,
    navigate,
    unreadMessagesCount,
    isMessagesActive,
    activeBuyerOrdersCount,
    onOpenSell,
    activeSellerOrdersCount,
    isSellerActive
  ]);

  if (!isMobile) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <SqueezePillNav
        items={mobileItems}
        activeId={activeMobileId}
        followHover={false}
        layoutGroupId="mobile-squeeze-nav"
        size="md"
        ariaLabel="Điều hướng di động UniCo"
        className="pointer-events-auto max-w-full backdrop-blur-md shadow-[var(--shadow-float)] ring-1 ring-ink/10"
      />
    </div>
  );
}
