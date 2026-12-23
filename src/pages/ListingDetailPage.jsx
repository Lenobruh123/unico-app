import SchoolLogoBadge from '../components/SchoolLogoBadge';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageSquare,
  Share2,
  ShieldCheck,
  Star,
  Store
} from'lucide-react';
import { useStore } from'../context/StoreContext';
import ProductCard from'../components/ProductCard';
import TrustScoreCard from'../components/TrustScoreCard';
import { calculateSellerTrustFromData } from'../utils/trustAndPricing';

const TYPE_LABELS = {
  '2hand' : 'Đồ 2hand',
  service: 'Dịch vụ HSSV',
  diy: 'Góc DIY'
};

function DetailSpecs({ item }) {
  const d = item.details || {};
  if (item.type ==='service') {
    return (
      <div className="rounded-xl bg-surfaceAlt/60 p-4 text-xs space-y-2">
        <div className="font-medium text-ink">Thông tin riêng · Dịch vụ HSSV</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
          <div className="rounded-lg bg-surface p-2.5">
            <div className="text-[11px] text-muted">Thời gian bàn giao</div>
            <div className="mt-0.5 font-medium text-ink">{d.turnaround || item.condition}</div>
          </div>
          <div className="rounded-lg bg-surface p-2.5">
            <div className="text-[11px] text-muted">Chỉnh sửa / hỗ trợ</div>
            <div className="mt-0.5 font-medium text-ink">{d.revisions ||'Hỗ trợ chỉnh sửa theo thỏa thuận'}</div>
          </div>
          <div className="rounded-lg bg-surface p-2.5">
            <div className="text-[11px] text-muted">Hình thức giao</div>
            <div className="mt-0.5 font-medium text-ink">{d.deliveryFormat || item.location}</div>
          </div>
        </div>
      </div>
    );
  }
  if (item.type ==='diy') {
    return (
      <div className="rounded-xl bg-surfaceAlt/60 p-4 text-xs space-y-2">
        <div className="font-medium text-ink">Thông tin riêng · Góc DIY thủ công</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
          <div className="rounded-lg bg-surface p-2.5">
            <div className="text-[11px] text-muted">Thời gian hoàn thiện</div>
            <div className="mt-0.5 font-medium text-ink">{d.leadTime || item.condition}</div>
          </div>
          <div className="rounded-lg bg-surface p-2.5">
            <div className="text-[11px] text-muted">Tùy chỉnh theo yêu cầu</div>
            <div className="mt-0.5 font-medium text-ink">{d.customizable ||'Có nhận đặt theo mẫu'}</div>
          </div>
          <div className="rounded-lg bg-surface p-2.5">
            <div className="text-[11px] text-muted">Chất liệu</div>
            <div className="mt-0.5 font-medium text-ink">{d.material ||'Thủ công HSSV'}</div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl bg-surfaceAlt/60 p-4 text-xs space-y-2">
      <div className="font-medium text-ink">Thông tin riêng · Đồ 2hand HSSV</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
        <div className="rounded-lg bg-surface p-2.5">
          <div className="text-[11px] text-muted">Tình trạng</div>
          <div className="mt-0.5 font-medium text-ink">{item.condition}</div>
        </div>
        <div className="rounded-lg bg-surface p-2.5">
          <div className="text-[11px] text-muted">Mức độ đã dùng</div>
          <div className="mt-0.5 font-medium text-ink">{d.usageDuration ||'Đã qua sử dụng'}</div>
        </div>
        <div className="rounded-lg bg-surface p-2.5">
          <div className="text-[11px] text-muted">Cam kết &amp; kiểm tra</div>
          <div className="mt-0.5 font-medium text-ink">{d.warrantyNote ||'Kiểm tra khi nhận hàng'}</div>
        </div>
      </div>
    </div>
  );
}

export default function ListingDetailPage({ onOpenChat, onQuickOrder, onNotify }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    isAuthenticated,
    allListings,
    listings,
    loading,
    reviews,
    orders,
    isFavorite,
    toggleFavorite,
    trackRecentlyViewed
  } = useStore();

  const pool = allListings.length ? allListings : listings;
  const item = useMemo(() => pool.find((x) => x.id === id) || null, [pool, id]);
  const galleryImages = useMemo(() => {
    if (!item) return [];
    const list = Array.isArray(item.images) && item.images.length > 0
      ? item.images.filter((u) => typeof u === 'string' && u.trim())
      : (item.image ? [item.image] : []);
    return Array.from(new Set(list));
  }, [item]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    setActiveImageIdx(0);
    if (item?.id) {
      trackRecentlyViewed(item.id);
    }
  }, [id, item?.id, trackRecentlyViewed]);

  const activeImageSrc = galleryImages[activeImageIdx] || item?.image || '';

  const itemReviews = useMemo(
    () => (item ? reviews.filter((r) => r.listingId === item.id) : []),
    [reviews, item]
  );

  const sellerTrust = useMemo(() => {
    if (!item) return null;
    return calculateSellerTrustFromData({
      sellerId: item.sellerId || 'u-local',
      sellerName: item.sellerName,
      verified: Boolean(item.verifiedSeller),
      listings: pool,
      reviews,
      orders
    });
  }, [item, pool, reviews, orders]);

  const sellerListings = useMemo(() => {
    if (!item) return [];
    const targetSellerId = item.sellerId ||'u-local';
    return pool
      .filter((x) => x.id !== item.id && (x.sellerId ||'u-local') === targetSellerId)
      .slice(0, 3);
  }, [pool, item]);

  const relatedListings = useMemo(() => {
    if (!item) return [];
    const sellerSet = new Set(sellerListings.map((x) => x.id));
    return pool
      .filter(
        (x) =>
          x.id !== item.id &&
          !sellerSet.has(x.id) &&
          (x.school === item.school || x.type === item.type)
      )
      .slice(0, 3);
  }, [pool, item, sellerListings]);

  async function handleShareLink() {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: item?.title ? `${item.title} — UniCo` : 'UniCo',
          text: item?.price ? `${item.title} · ${Number(item.price).toLocaleString('vi-VN')}₫ trên UniCo` : 'Xem tin đăng trên UniCo',
          url: shareUrl
        });
        return;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        if (onNotify) onNotify('Đã sao chép liên kết sản phẩm vào bộ nhớ tạm!');
        return;
      }
    } catch {
      // Fallback bên dưới
    }
    if (onNotify) onNotify(`Liên kết sản phẩm: ${shareUrl}`);
  }

  if (loading && !item) {
    return (
      <div className="w-full py-2 space-y-5">
        <div className="h-8 w-44 rounded-lg bg-surfaceAlt/80"/>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 h-80 sm:h-96 rounded-2xl bg-surfaceAlt/80"/>
          <div className="lg:col-span-6 h-80 sm:h-96 rounded-2xl bg-surfaceAlt/80"/>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
        <div className="rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-8 sm:p-12 text-center space-y-4">
          <h1 className="text-lg font-medium text-ink">Không tìm thấy tin đăng này</h1>
          <p className="text-xs sm:text-sm text-secondary max-w-md mx-auto">
            Sản phẩm hoặc dịch vụ có thể đã được người bán gỡ xuống hoặc đường dẫn không còn tồn tại.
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

  const remainingStock = typeof item.stock ==='number'? item.stock : 1;
  const isSoldOut2hand = item.type ==='2hand'&& remainingStock <= 0;
  const liked = isFavorite(item.id);
  const sellerProfileId = encodeURIComponent(item.sellerId ||'u-local');
  const sellerQuery = item.sellerName ?`?seller=${encodeURIComponent(item.sellerName)}`: '';
  const sellerProfilePath =`/seller/${sellerProfileId}${sellerQuery}`;

  return (
    <div className="w-full py-1 sm:py-2 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Đường dẫn trang" className="flex items-center gap-1.5 text-xs text-muted min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1 font-medium text-secondary hover:text-ink transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Khám phá
          </button>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          <span className="shrink-0">{TYPE_LABELS[item.type] || item.category}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          <span className="truncate text-ink font-medium">{item.title}</span>
        </nav>

        <button
          type="button"
          onClick={handleShareLink}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink transition-colors duration-150 ease-unslop"
        >
          <Share2 className="h-3.5 w-3.5 text-secondary" strokeWidth={1.6} />
          <span>Sao chép link</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-2.5">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surfaceAlt shadow-[var(--shadow-sm)]">
            <img
              src={activeImageSrc}
              alt={item.title}
              className="h-full w-full object-cover"
            />
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  onClick={() => setActiveImageIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-overlayBg text-overlayInk backdrop-blur-sm transition-opacity hover:opacity-90"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  aria-label="Ảnh tiếp theo"
                  onClick={() => setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-overlayBg text-overlayInk backdrop-blur-sm transition-opacity hover:opacity-90"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={2} />
                </button>
                <span className="absolute bottom-3 right-3 rounded-md bg-overlayBg px-2 py-0.5 text-[11px] font-medium text-overlayInk backdrop-blur-sm">
                  {activeImageIdx + 1} / {galleryImages.length}
                </span>
              </>
            )}
            {isSoldOut2hand ? (
              <span className="absolute left-3 top-3 inline-flex items-center rounded-md bg-overlayBg px-2.5 py-1 text-xs font-medium text-overlayInk backdrop-blur-sm">
                Đã có người đặt
              </span>
            ) : (
              Number(item.price) > 200000 && (
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-overlayBg px-2.5 py-1 text-xs font-medium text-overlayInk backdrop-blur-sm">
                  <ShieldCheck className="h-3.5 w-3.5 text-brandGreen shrink-0" strokeWidth={1.75} />
                  Hỗ trợ KnosPay Escrow
                </span>
              )
            )}

            {isAuthenticated && (
              <button
                type="button"
                aria-pressed={liked}
                aria-label={liked ? `Bỏ tim ${item.title}` : `Tim ${item.title}`}
                onClick={() => {
                  const res = toggleFavorite(item);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
                className="absolute right-3 top-3 z-10 inline-flex items-center justify-center bg-transparent p-1.5 transition-transform duration-150 ease-unslop hover:scale-110 active:scale-90"
              >
                <Heart
                  className={`h-6 w-6 transition-colors duration-150 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] ${
                    liked
                      ? 'fill-rose-500 text-rose-500'
                      : 'fill-transparent text-white hover:text-rose-200'
                  }`}
                  strokeWidth={2}
                />
              </button>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-surfaceAlt transition-opacity duration-150 ${
                    idx === activeImageIdx
                      ? 'ring-2 ring-ink opacity-100'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${item.title} - ảnh ${idx + 1}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          )}
          </div>

          <Link
            to={sellerProfilePath}
            className="flex items-center justify-between gap-3 rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-4 transition-colors duration-150 ease-unslop group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surfaceAlt font-medium text-sm text-ink">
                {(item.sellerName ||'U').trim().charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-sm text-ink group-hover:text-accent transition-colors truncate">
                    {item.sellerName}
                  </span>
                  {item.verifiedSeller && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-positiveSoft px-1.5 py-0.5 text-[11px] font-medium text-positive">
                      <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                      HSSV xác thực
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted truncate">
                  <SchoolLogoBadge school={item.school} size="sm" />
                  <span className="truncate">{item.school}</span>
                </div>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-surfaceAlt px-3 py-1.5 text-xs font-medium text-ink">
              <Store className="h-3.5 w-3.5 text-secondary" strokeWidth={1.6} />
              <span>Xem shop</span>
            </span>
          </Link>
          <TrustScoreCard trust={sellerTrust} compact />
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-surface p-4 sm:p-6 space-y-4 shadow-[var(--shadow-sm)]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-surfaceAlt px-2.5 py-0.5 font-medium text-secondary">
                {TYPE_LABELS[item.type] || item.category}
              </span>
              <span className="text-muted">{item.category}</span>
            </div>
            {item.avgRating > 0 && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-secondary">
                <Star className="h-3.5 w-3.5 text-warning" strokeWidth={1.6} />
                {item.avgRating} ({itemReviews.length} đánh giá)
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-medium text-ink leading-snug">
            {item.title}
          </h1>

          <div className="flex flex-wrap items-baseline justify-between gap-3 rounded-xl bg-surfaceAlt/60 px-4 py-3">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-medium tabular-nums text-ink">
                {Number(item.price).toLocaleString('vi-VN')}₫
              </span>
              {Number(item.oldPrice) > Number(item.price) && (
                <span className="font-mono text-xs tabular-nums line-through text-muted">
                  {Number(item.oldPrice).toLocaleString('vi-VN')}₫
                </span>
              )}
            </div>
            <span className="font-mono text-xs tabular-nums text-muted">
              {item.type === 'service' ? 'Nhận đặt lịch linh hoạt' : item.type === 'diy' ? 'Nhận làm theo đơn' : remainingStock > 0 ? `Còn ${remainingStock} sản phẩm` : 'Hết hàng'}
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-secondary">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-muted shrink-0" strokeWidth={1.5} />
              <span>
                Điểm giao / bàn giao: <span className="font-medium text-ink">{item.location}</span>
              </span>
            </div>
            <p className="text-sm text-secondary leading-relaxed pt-1">{item.description}</p>
          </div>

          <DetailSpecs item={item} />

          <div className="rounded-xl bg-positiveSoft p-3.5 text-xs space-y-1.5">
            <div className="font-medium text-positive">Lựa chọn bảo vệ giao dịch khi thanh toán</div>
            <div className="text-secondary">
              <span className="font-medium text-ink">KnosPay (Giữ tiền trung gian):</span> UniCo giữ tiền an toàn tới khi bạn xác nhận đã nhận hàng, file hoặc ảnh đạt yêu cầu mới giải ngân cho người bán.
            </div>
            <div className="text-secondary">
              <span className="font-medium text-ink">Chuyển trực tiếp / Campus COD:</span> Giao dịch nhanh trực tiếp hoặc hẹn gặp tại cổng trường, KTX.
            </div>
          </div>

          {isAuthenticated ? (
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                aria-pressed={liked}
                onClick={() => {
                  const res = toggleFavorite(item);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
                  liked
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : 'bg-surfaceAlt text-ink'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${liked ? 'fill-rose-500 text-rose-500' : 'text-secondary'}`}
                  strokeWidth={1.75}
                />
                <span>{liked ? 'Đã tim' : 'Tim'}</span>
              </button>

              {!(user?.id && item.sellerId === user.id) && (
                <button
                  type="button"
                  onClick={() => onOpenChat && onOpenChat(item)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-surfaceAlt px-4 text-xs font-medium text-ink transition-colors duration-150 ease-unslop"
                >
                  <MessageSquare className="h-4 w-4 text-secondary" strokeWidth={1.6} />
                  <span>Liên hệ</span>
                </button>
              )}

              {user?.id && item.sellerId === user.id ? (
                <Link
                  to={`/sell/edit/${encodeURIComponent(item.id)}`}
                  className="inline-flex h-10 flex-1 min-w-[140px] items-center justify-center rounded-xl bg-surfaceAlt px-5 text-xs font-medium text-ink hover:bg-surfaceAlt/80 transition-colors duration-150 ease-unslop"
                >
                  Tin của bạn · Chỉnh sửa
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={isSoldOut2hand}
                  onClick={() => onQuickOrder && onQuickOrder(item)}
                  className="inline-flex h-10 flex-1 min-w-[140px] items-center justify-center rounded-xl bg-accent px-5 text-xs font-medium text-white shadow-[var(--shadow-accent)] hover:bg-accentHover dark:bg-ink dark:text-canvas dark:hover:bg-ink/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 ease-unslop"
                >
                  {isSoldOut2hand ? 'Đã có người đặt' : 'Đặt mua ngay'}
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-surfaceAlt/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-secondary">
                Chế độ Khách chỉ xem sản phẩm. Đăng nhập để tim, nhắn tin và đặt mua.
              </div>
              <Link
                to={`/auth?redirect=${encodeURIComponent(`/listing/${item.id}`)}`}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-accent px-4 text-xs font-medium text-white shadow-[var(--shadow-accent)] hover:bg-accentHover dark:bg-ink dark:text-canvas dark:hover:bg-ink/90 transition-colors duration-150 ease-unslop"
              >
                Đăng nhập ngay
              </Link>
            </div>
          )}
        </div>
      </div>

      <section className="rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-4 sm:p-6 space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-ink">
          <span className="inline-flex items-center gap-1.5 text-sm">
            <Star className="h-4 w-4 text-warning" strokeWidth={1.6} />
            Đánh giá từ cộng đồng HSSV{' '}
            <span className="font-mono text-xs tabular-nums text-muted">({itemReviews.length})</span>
          </span>
          {item.avgRating > 0 && (
            <span className="font-mono tabular-nums text-secondary">{item.avgRating} / 5.0</span>
          )}
        </div>

        {itemReviews.length === 0 ? (
          <p className="text-xs text-muted py-2">
            Chưa có đánh giá nào cho tin đăng này. Bạn có thể đánh giá sau khi hoàn tất đơn hàng.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {itemReviews.map((r) => (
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

      {sellerListings.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-medium text-ink">
              Tin đăng khác từ {item.sellerName}
            </h2>
            <Link
              to={sellerProfilePath}
              className="text-xs font-medium text-accent hover:underline"
            >
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sellerListings.map((other) => (
              <ProductCard
                key={other.id}
                item={other}
                isLiked={isFavorite(other.id)}
                onSelect={(prod) => navigate(`/listing/${prod.id}`)}
                onContact={onOpenChat}
                onToggleFavorite={(prod) => {
                  const res = toggleFavorite(prod);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
              />
            ))}
          </div>
        </section>
      )}

      {relatedListings.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-medium text-ink">
              Gợi ý cùng trường &amp; phân loại
            </h2>
            <Link
              to="/"
              className="text-xs font-medium text-secondary hover:text-ink"
            >
              Khám phá thêm
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedListings.map((rel) => (
              <ProductCard
                key={rel.id}
                item={rel}
                isLiked={isFavorite(rel.id)}
                onSelect={(prod) => navigate(`/listing/${prod.id}`)}
                onContact={onOpenChat}
                onToggleFavorite={(prod) => {
                  const res = toggleFavorite(prod);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
