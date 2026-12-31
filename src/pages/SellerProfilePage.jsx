import { useEffect, useMemo, useState } from'react';
import { Link, useNavigate, useParams, useSearchParams } from'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  GraduationCap,
  MapPin,
  Package,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star
} from'lucide-react';
import { useStore } from'../context/StoreContext';
import ProductCard from'../components/ProductCard';
import TrustScoreCard from'../components/TrustScoreCard';
import { calculateSellerTrustFromData } from'../utils/trustAndPricing';

const TYPE_TABS = [
  { id: 'all', label: 'Tất cả tin'},
  { id: '2hand', label: 'Đồ 2hand'},
  { id: 'service', label: 'Dịch vụ HSSV'},
  { id: 'diy', label: 'Góc DIY'}
];

const VERIFY_LABELS = {
  card_and_face: 'Thẻ HSSV & Đối chiếu khuôn mặt',
  edu_email: 'Email học đường (.edu.vn)',
  student_card: 'Thẻ học sinh / sinh viên'
};

export default function SellerProfilePage({ onOpenChat, onNotify }) {
  const { sellerId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    isMobile,
    allListings,
    listings,
    loading,
    reviews,
    orders,
    user,
    isFavorite,
    toggleFavorite
  } = useStore();

  const [activeType, setActiveType] = useState('all');

  useEffect(() => {
    setActiveType('all');
  }, [sellerId]);

  const pool = allListings.length ? allListings : listings;
  const sellerNameParam = searchParams.get('seller') ||'';

  const accountListings = useMemo(() => {
    return pool.filter((item) => (item.sellerId ||'u-local') === sellerId);
  }, [pool, sellerId]);

  const sellerListings = useMemo(() => {
    if (!sellerNameParam) return accountListings;
    const exact = accountListings.filter((item) => item.sellerName === sellerNameParam);
    return exact.length > 0 ? exact : accountListings;
  }, [accountListings, sellerNameParam]);

  const matchedUser = useMemo(() => {
    return user && user.id === sellerId ? user : null;
  }, [user, sellerId]);

  const sellerProfile = useMemo(() => {
    const sample = sellerListings[0] || accountListings[0] || null;
    if (!sample && !matchedUser) return null;

    const displayName =
      sellerNameParam ||
      sample?.sellerName ||
      matchedUser?.name ||
      'Thành viên UniCo';

    const isExactPrimaryUser =
      matchedUser && (!sellerNameParam || sellerNameParam === matchedUser.name);

    const school =
      (isExactPrimaryUser && matchedUser.school) ||
      sample?.school ||
      matchedUser?.school ||
      'Cộng đồng HSSV UniCo';

    const role =
      (isExactPrimaryUser && matchedUser.role) ||
      (school.toLowerCase().includes('thpt') ? 'Học sinh THPT' : 'Sinh viên ĐH–CĐ');

    const verified = Boolean(sample?.verifiedSeller || matchedUser?.verified);
    const verifiedMethod = isExactPrimaryUser ? matchedUser?.verifiedMethod : null;

    return {
      id: sellerId,
      name: displayName,
      school,
      role,
      verified,
      verifiedMethod
    };
  }, [sellerListings, accountListings, matchedUser, sellerNameParam, sellerId]);

  const filteredListings = useMemo(() => {
    if (activeType ==='all') return sellerListings;
    return sellerListings.filter((item) => item.type === activeType);
  }, [sellerListings, activeType]);

  const sellerReviews = useMemo(() => {
    const listingMap = new Map(sellerListings.map((item) => [item.id, item]));
    return reviews
      .filter((rev) => listingMap.has(rev.listingId))
      .map((rev) => ({
        ...rev,
        listingTitle: listingMap.get(rev.listingId)?.title ||'Sản phẩm UniCo'
      }));
  }, [reviews, sellerListings]);

  const sellerTrust = useMemo(() => {
    if (!sellerProfile) return null;
    return calculateSellerTrustFromData({
      sellerId,
      sellerName: sellerProfile.name,
      verified: sellerProfile.verified,
      listings: sellerListings,
      reviews,
      orders
    });
  }, [sellerProfile, sellerId, sellerListings, reviews, orders]);

  const stats = useMemo(() => {
    const totalSold = sellerListings.reduce((sum, item) => sum + (Number(item.sold) || 0), 0);
    const ratingAvg = sellerReviews.length
      ? (
          sellerReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) /
          sellerReviews.length
        ).toFixed(1)
      : null;
    const pickupLocations = Array.from(
      new Set(sellerListings.map((item) => item.location).filter(Boolean))
    ).slice(0, 2);

    return {
      activeCount: sellerListings.length,
      totalSold,
      ratingAvg,
      reviewCount: sellerReviews.length,
      pickupLocations
    };
  }, [sellerListings, sellerReviews]);

  async function handleShareShop() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: sellerProfile?.name ? `Shop ${sellerProfile.name} — UniCo` : 'Shop UniCo',
          text: 'Xem các tin đăng uy tín trên UniCo',
          url
        });
        return;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        if (onNotify) onNotify('Đã sao chép liên kết trang shop người bán!');
        return;
      }
    } catch {
      // Fallback
    }
    if (onNotify) onNotify(`Liên kết shop: ${url}`);
  }

  if (loading && !sellerProfile) {
    return (
      <div className="w-full py-2 space-y-5">
        <div className="h-40 rounded-2xl bg-surfaceAlt/80"/>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-72 rounded-xl bg-surfaceAlt/80"/>
          <div className="h-72 rounded-xl bg-surfaceAlt/80"/>
          <div className="h-72 rounded-xl bg-surfaceAlt/80"/>
        </div>
      </div>
    );
  }

  if (!sellerProfile) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
        <div className="rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-8 sm:p-12 text-center space-y-4">
          <h1 className="text-lg font-medium text-ink">Không tìm thấy hồ sơ người bán</h1>
          <p className="text-xs sm:text-sm text-secondary max-w-md mx-auto">
            Tài khoản này chưa có tin đăng công khai hoặc đường dẫn không hợp lệ.
          </p>
          <div className="pt-1">
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors duration-150 ease-unslop"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
              Quay lại trang khám phá
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-1 sm:py-2 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Quay lại</span>
        </button>

        <button
          type="button"
          onClick={handleShareShop}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink transition-colors duration-150 ease-unslop"
        >
          <Share2 className="h-3.5 w-3.5 text-secondary" strokeWidth={1.6} />
          <span>Chia sẻ shop</span>
        </button>
      </div>

      <section className="rounded-2xl bg-surface p-4 sm:p-6 shadow-[var(--shadow-sm)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-surfaceAlt text-lg sm:text-xl font-medium text-ink">
              {sellerProfile.name.trim().charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-medium text-ink truncate">
                  {sellerProfile.name}
                </h1>
                {sellerProfile.verified && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-positiveSoft px-2 py-0.5 text-xs font-medium text-positive">
                    <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                    HSSV đã xác thực
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary">
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-3.5 w-3.5 text-muted" strokeWidth={1.6} />
                  {sellerProfile.role} · {sellerProfile.school}
                </span>
                {sellerProfile.verifiedMethod && (
                  <span className="inline-flex items-center gap-1 text-positive">
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                    {VERIFY_LABELS[sellerProfile.verifiedMethod] ||'Đã xác thực nội khu'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {sellerNameParam && accountListings.length > sellerListings.length && (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="inline-flex h-8 shrink-0 items-center rounded-lg bg-surfaceAlt px-3 text-xs font-medium text-ink"
            >
              Xem toàn bộ ({accountListings.length} tin)
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 pt-2 text-xs">
          <div className="rounded-xl bg-surfaceAlt/60 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-muted">
              <Package className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Tin đang đăng</span>
            </div>
            <div className="font-mono text-base sm:text-lg font-medium tabular-nums text-ink">
              {stats.activeCount}
            </div>
          </div>

          <div className="rounded-xl bg-surfaceAlt/60 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-muted">
              <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Lượt đã bán</span>
            </div>
            <div className="font-mono text-base sm:text-lg font-medium tabular-nums text-ink">
              {stats.totalSold}
            </div>
          </div>

          <div className="rounded-xl bg-surfaceAlt/60 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-muted">
              <Star className="h-3.5 w-3.5 text-warning" strokeWidth={1.6} />
              <span>Đánh giá uy tín</span>
            </div>
            <div className="font-mono text-base sm:text-lg font-medium tabular-nums text-ink">
              {stats.ratingAvg ? `${stats.ratingAvg}/5` : 'Mới'}{' '}
              <span className="font-sans text-xs font-normal text-muted">
                ({stats.reviewCount} lượt)
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-surfaceAlt/60 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-muted">
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Điểm hẹn chính</span>
            </div>
            <div className="text-xs font-medium text-ink line-clamp-2">
              {stats.pickupLocations.length > 0
                ? stats.pickupLocations.join(' · ')
                : sellerProfile.school}
            </div>
          </div>
        </div>
      </section>

      <TrustScoreCard trust={sellerTrust} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-medium text-ink">
            Sản phẩm &amp; dịch vụ của {sellerProfile.name}
          </h2>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {TYPE_TABS.map((t) => {
              const active = activeType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveType(t.id)}
                  className={`inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
                    active
                      ? 'bg-ink text-canvas'
                      : 'bg-surface text-secondary hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredListings.length === 0 ? (
          <div className="rounded-xl bg-surface/95 shadow-[var(--shadow-sm)] p-8 text-center space-y-2">
            <p className="text-xs text-muted">Không có tin đăng nào trong phân loại này.</p>
            {activeType !=='all'&& (
              <button
                type="button"
                onClick={() => setActiveType('all')}
                className="inline-flex h-8 items-center rounded-lg bg-surfaceAlt px-3 text-xs font-medium text-ink"
              >
                Xem tất cả tin của shop
              </button>
            )}
          </div>
        ) : (
          <div
            className={`grid ${
              isMobile
                ? 'grid-cols-2 gap-2.5'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
            }`}
          >
            {filteredListings.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                compact={isMobile}
                isLiked={isFavorite(item.id)}
                onSelect={(prod) => navigate(`/listing/${prod.id}`)}
                onContact={onOpenChat}
                onToggleFavorite={(prod) => {
                  const res = toggleFavorite(prod);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
              />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-4 sm:p-6 space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-ink">
          <span className="inline-flex items-center gap-1.5 text-sm">
            <Star className="h-4 w-4 text-warning" strokeWidth={1.6} />
            Đánh giá từ người mua{' '}
            <span className="font-mono text-xs tabular-nums text-muted">({sellerReviews.length})</span>
          </span>
          {stats.ratingAvg && (
            <span className="font-mono tabular-nums text-secondary">{stats.ratingAvg} / 5.0</span>
          )}
        </div>

        {sellerReviews.length === 0 ? (
          <p className="text-xs text-muted py-2">
            Người bán này chưa có đánh giá công khai nào.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sellerReviews.map((r) => (
              <div key={r.id} className="rounded-xl bg-surfaceAlt/60 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-ink">
                    {r.reviewerName} <span className="font-normal text-muted">({r.reviewerSchool})</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-warning">
                    <Star className="h-3.5 w-3.5" strokeWidth={1.6} />
                    {r.rating}/5
                  </span>
                </div>
                <Link
                  to={`/listing/${r.listingId}`}
                  className="block text-[11px] font-medium text-accent hover:underline truncate"
                >
                  Sản phẩm: {r.listingTitle}
                </Link>
                <blockquote className="hanging-quote text-secondary leading-relaxed">{r.comment}</blockquote>
                {r.usedKnosPay && (
                  <span className="inline-block rounded-md bg-positiveSoft px-2 py-0.5 text-[11px] font-medium text-positive">
                    Đã xác thực qua KnosPay
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
