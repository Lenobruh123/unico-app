import { useEffect, useMemo, useState } from'react';
import { Link, useLocation, useNavigate, useSearchParams } from'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  Heart,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  PlusCircle,
  School,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  UserCog
} from'lucide-react';
import { useStore } from'../context/StoreContext';
import ProductCard from'../components/ProductCard';
import StudentVerifyPanel from'../components/StudentVerifyPanel';
import AccountSettingsPanel from'../components/AccountSettingsPanel';

const VERIFY_METHOD_LABELS = {
  edu_email: 'Email học đường (.edu / .edu.vn)',
  card_and_face: 'Thẻ HSSV & Đối chiếu khuôn mặt',
  student_card: 'Thẻ HSSV',
  pending_review: 'Đang chờ duyệt thẻ HSSV',
  none: 'Chưa xác thực'
};

export default function ProfilePage({ onOpenChat, onNotify }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    isMobile,
    user,
    unverifiedOrderLimit,
    workspaceMode,
    setWorkspaceMode,
    allListings,
    orders,
    favorites,
    unreadMessagesCount,
    isFavorite,
    toggleFavorite,
    clearFavorites,
    logoutUser,
    isAdminAccount,
    isAdminModeActive,
    setAdminMode
  } = useStore();

  const requestedVerify =
    searchParams.get('section') ==='verify'||
    location.hash ==='#verify'||
    location.hash ==='#profile-verify';
  const rawRedirect = searchParams.get('redirect') || '';
  const redirectPath = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '';
  const [verifyFocusTick, setVerifyFocusTick] = useState(() => (requestedVerify ? 1 : 0));

  useEffect(() => {
    if (requestedVerify) {
      setVerifyFocusTick((n) => n + 1);
    }
  }, [requestedVerify]);

  useEffect(() => {
    if (verifyFocusTick > 0) {
      const timer = setTimeout(() => {
        document.getElementById('profile-verify')?.scrollIntoView({ behavior: 'smooth', block: 'start'});
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [verifyFocusTick]);

  const currentBuyerId = user?.id ||'guest';

  const myOrdersCount = useMemo(
    () => orders.filter((ord) => (ord.buyerId ||'guest') === currentBuyerId).length,
    [orders, currentBuyerId]
  );

  const activeOrdersCount = useMemo(
    () =>
      orders.filter(
        (ord) =>
          (ord.buyerId ||'guest') === currentBuyerId &&
          ord.status !=='completed'&&
          ord.status !=='cancelled'
      ).length,
    [orders, currentBuyerId]
  );

  const myListingsCount = useMemo(() => {
    if (!user?.verified) return 0;
    return allListings.filter((item) => item.sellerId === user.id).length;
  }, [allListings, user]);

  function handleSwitchRole(nextMode) {
    setWorkspaceMode(nextMode);
    if (onNotify) {
      onNotify(
        nextMode ==='seller'
          ? 'Đã chuyển sang không gian Kênh người bán'
          : 'Đã chuyển sang không gian Người mua'
      );
    }
    navigate(nextMode ==='seller'? '/seller-center' : '/');
  }

  function scrollToVerify() {
    setVerifyFocusTick((n) => n + 1);
  }

  return (
    <div className="w-full py-1 sm:py-2 space-y-6">
      {isAdminAccount && (
        <section className="rounded-2xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 text-positive" strokeWidth={1.8} />
              <span>Chế độ hoạt động tài khoản Quản trị viên</span>
            </div>
            <p className="text-xs text-muted">
              Chuyển đổi linh hoạt giữa trải nghiệm Người mua/bán bình thường và Bảng điều phối Admin UniCo.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-surfaceAlt p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setAdminMode('user');
                onNotify?.('Đã chuyển sang chế độ Người mua / bán');
                navigate('/');
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${!isAdminModeActive ? 'bg-ink text-canvas shadow-[var(--shadow-sm)]' : 'text-secondary hover:text-ink'}`}
            >
              Người mua / bán
            </button>
            <button
              type="button"
              onClick={() => {
                setAdminMode('admin');
                onNotify?.('Đã kích hoạt chế độ Quản trị Admin UniCo');
                navigate('/admin?tab=overview');
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${isAdminModeActive ? 'bg-ink text-canvas shadow-[var(--shadow-sm)]' : 'text-secondary hover:text-ink'}`}
            >
              Quản trị Admin
            </button>
          </div>
        </section>
      )}
      <section className="rounded-2xl bg-surface p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl text-base sm:text-lg font-medium ${
                user?.verified
                  ? 'bg-positiveSoft text-positive'
                  : 'bg-surfaceAlt text-ink'
              }`}
            >
              {user?.name ? user.name.trim().charAt(0).toUpperCase() : 'K'}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-medium text-ink truncate">
                  {user?.name ||'Khách chưa đăng nhập'}
                </h1>
                {user?.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-positiveSoft px-2.5 py-0.5 text-[11px] font-medium text-positive">
                    <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
                    HSSV đã xác thực
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warningSoft px-2.5 py-0.5 text-[11px] font-medium text-warning">
                    <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.7} />
                    Chưa xác thực HSSV
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <School className="h-3.5 w-3.5 text-muted" strokeWidth={1.6} />
                  {user?.school ||'Chưa liên kết trường THPT / Đại học'}
                </span>
                {user?.contact && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                    <Mail className="h-3.5 w-3.5 text-muted" strokeWidth={1.6} />
                    {user.contact}
                  </span>
                )}
              </div>

              <div className="text-[11px] text-muted">
                {user
                  ?`${user.role ||'Thành viên UniCo'} · Phương thức: ${VERIFY_METHOD_LABELS[user.verifiedMethod] ||'Chưa xác thực'}`
                  :`Giới hạn đơn hiện tại: tối đa ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫ và chưa mở khóa đăng bán.`}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {!user?.verified && (
              <button
                type="button"
                onClick={scrollToVerify}
                className="inline-flex h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
              >
                <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                <span>Xác thực HSSV ngay</span>
              </button>
            )}
            <Link
              to="/auth"
              className="inline-flex h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg bg-surfaceAlt px-3.5 text-xs font-medium text-ink transition-colors"
            >
              <UserCog className="h-4 w-4 text-secondary" strokeWidth={1.6} />
              <span>{user ? 'Đổi tài khoản' : 'Đăng nhập / Đăng ký'}</span>
            </Link>
            {user && (
              <button
                type="button"
                onClick={() => {
                  logoutUser();
                  if (onNotify) onNotify('Đã đăng xuất tài khoản HSSV');
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-secondary hover:text-danger transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Đăng xuất</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 pt-1">
          <Link
            to="/orders"
            className="rounded-xl bg-surfaceAlt/60 p-3.5 transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Đơn mua</span>
              <Package className="h-4 w-4 text-secondary" strokeWidth={1.6} />
            </div>
            <div className="font-mono text-xl font-medium tabular-nums text-ink">{myOrdersCount}</div>
            <div className="text-[11px] text-secondary">
              {activeOrdersCount > 0 ?`${activeOrdersCount} đơn đang xử lý`: 'Theo dõi & giải ngân KnosPay'}
            </div>
          </Link>

          <Link
            to="/messages"
            className="rounded-xl bg-surfaceAlt/60 p-3.5 transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Tin nhắn</span>
              <MessageSquare className="h-4 w-4 text-secondary" strokeWidth={1.6} />
            </div>
            <div className="font-mono text-xl font-medium tabular-nums text-ink">
              {unreadMessagesCount}
            </div>
            <div className="text-[11px] text-secondary">
              {unreadMessagesCount > 0 ? 'Tin nhắn chưa đọc' : 'Đã đọc tất cả hội thoại'}
            </div>
          </Link>

          <a
            href="#profile-favorites"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('profile-favorites')?.scrollIntoView({ behavior: 'smooth'});
            }}
            className="rounded-xl bg-surfaceAlt/60 p-3.5 transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Sản phẩm đã tim</span>
              <Heart className="h-4 w-4 text-rose-500" strokeWidth={1.7} />
            </div>
            <div className="font-mono text-xl font-medium tabular-nums text-ink">{favorites.length}</div>
            <div className="text-[11px] text-secondary">Lưu nhanh để xem lại sau</div>
          </a>

          <button
            type="button"
            onClick={() => handleSwitchRole('seller')}
            className="btn-multiline whitespace-normal text-left rounded-xl bg-surfaceAlt/60 p-3.5 transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Tin đang bán</span>
              <Store className="h-4 w-4 text-secondary" strokeWidth={1.6} />
            </div>
            <div className="font-mono text-xl font-medium tabular-nums text-ink">{myListingsCount}</div>
            <div className="text-[11px] text-secondary">
              {user?.verified ? 'Vào Kênh người bán' : 'Cần xác thực HSSV'}
            </div>
          </button>
        </div>
      </section>

      <StudentVerifyPanel
        defaultExpanded={requestedVerify || verifyFocusTick > 0}
        onNotify={onNotify}
        onVerified={() => {
          if (redirectPath) {
            navigate(redirectPath);
          }
        }}
      />

      <AccountSettingsPanel onNotify={onNotify} />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl bg-surface p-5 space-y-3.5 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink">Chuyển đổi nhanh vai trò &amp; lối tắt</h2>
            <span className="rounded-full bg-surfaceAlt px-2.5 py-0.5 text-[11px] font-medium text-secondary">
              Đang ở: {workspaceMode ==='seller'? 'Kênh người bán' : 'Người mua'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleSwitchRole('buyer')}
              className={`btn-multiline whitespace-normal flex items-center justify-between gap-2 rounded-xl p-3.5 text-left transition-colors ${
                workspaceMode ==='buyer'
                  ? 'bg-accentSoft/60'
                  : 'bg-surfaceAlt/50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.7} />
                <div>
                  <div className="text-xs font-medium text-ink">Chế độ Người mua</div>
                  <div className="text-[11px] text-muted">Khám phá đồ 2hand, dịch vụ, DIY</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={() => handleSwitchRole('seller')}
              className={`btn-multiline whitespace-normal flex items-center justify-between gap-2 rounded-xl p-3.5 text-left transition-colors ${
                workspaceMode ==='seller'
                  ? 'bg-positiveSoft/70'
                  : 'bg-surfaceAlt/50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Store className="h-4 w-4 shrink-0 text-positive" strokeWidth={1.7} />
                <div>
                  <div className="text-xs font-medium text-ink">Kênh người bán</div>
                  <div className="text-[11px] text-muted">Quản lý kho tin, đơn &amp; KnosPay</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.6} />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to="/sell/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
            >
              <PlusCircle className="h-4 w-4" strokeWidth={1.6} />
              <span>Đăng tin bán mới</span>
            </Link>
            <Link
              to="/orders"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surfaceAlt px-3.5 text-xs font-medium text-ink transition-colors"
            >
              <Package className="h-4 w-4 text-secondary" strokeWidth={1.6} />
              <span>Đơn mua &amp; KnosPay</span>
            </Link>
            <Link
              to="/messages"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surfaceAlt px-3.5 text-xs font-medium text-ink transition-colors"
            >
              <MessageSquare className="h-4 w-4 text-secondary" strokeWidth={1.6} />
              <span>Hộp thư tin nhắn</span>
            </Link>
            {user?.verified && (
              <Link
                to={`/seller/${encodeURIComponent(user.id)}?seller=${encodeURIComponent(user.name)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surfaceAlt px-3.5 text-xs font-medium text-ink transition-colors"
              >
                <Store className="h-4 w-4 text-secondary" strokeWidth={1.6} />
                <span>Trang shop công khai</span>
              </Link>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-surface p-5 space-y-3 shadow-[var(--shadow-sm)]">
          <h2 className="text-sm font-medium text-ink">Lối tắt tài khoản &amp; An toàn</h2>
          <p className="text-xs text-muted">
            Quản lý nhanh đơn hàng, tin nhắn trao đổi và chính sách bảo vệ giao dịch trên UniCo.
          </p>
          <div className="space-y-2">
            {[
              { to: '/orders', title: 'Đơn mua của tôi', desc: 'Theo dõi trạng thái thanh toán & nhận hàng' },
              { to: '/seller-center', title: 'Kênh người bán', desc: 'Quản lý tin đăng và đơn khách đặt' },
              { to: '/messages', title: 'Hộp thư tin nhắn', desc: 'Trao đổi điểm hẹn và thỏa thuận giá' },
              { to: '/knospay', title: 'An toàn KnosPay', desc: 'Cơ chế giữ tiền trung gian bảo vệ người mua' }
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between gap-2 rounded-xl bg-surfaceAlt/50 px-3 py-2.5 text-left text-xs text-secondary hover:bg-surfaceAlt hover:text-ink transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-medium text-ink truncate">{item.title}</div>
                  <div className="text-[11px] text-muted truncate">{item.desc}</div>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-secondary">Mở →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section
        id="profile-favorites"
        className="rounded-2xl bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-sm)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" strokeWidth={1.7} />
            <h2 className="text-base font-medium text-ink">
              Sản phẩm đã tim{' '}
              <span className="font-mono text-xs tabular-nums text-muted">({favorites.length})</span>
            </h2>
          </div>
          {favorites.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearFavorites();
                if (onNotify) onNotify('Đã xóa toàn bộ danh sách sản phẩm đã tim');
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-secondary hover:text-danger transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Xóa tất cả</span>
            </button>
          )}
        </div>

        {favorites.length === 0 ? (
          <div className="rounded-xl bg-surfaceAlt/40 p-8 text-center space-y-2.5">
            <p className="text-xs sm:text-sm text-secondary">
              Bạn chưa tim sản phẩm hoặc dịch vụ nào.
            </p>
            <Link
              to="/"
              onClick={() => setWorkspaceMode('buyer')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
            >
              Khám phá chợ HSSV ngay
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {favorites.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                compact={isMobile}
                isLiked={isFavorite(item.id)}
                onSelect={(selected) => navigate(`/listing/${selected.id}`)}
                onContact={onOpenChat}
                onToggleFavorite={(toggled) => {
                  const res = toggleFavorite(toggled);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
