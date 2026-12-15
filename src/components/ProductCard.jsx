import { Link } from 'react-router-dom';
import { BadgeCheck, MapPin, Heart, Star, ShieldCheck, Clock, Store } from 'lucide-react';

const TYPE_LABELS = {
  '2hand': 'Đồ 2hand',
  service: 'Dịch vụ HSSV',
  diy: 'Góc DIY'
};

export default function ProductCard({ item, onSelect, isLiked = false, onToggleFavorite, compact = false }) {
  const remainingStock = typeof item.stock === 'number' ? item.stock : 1;
  const isSoldOut2hand = item.type === '2hand' && remainingStock <= 0;
  const highlightDetail =
    item.type === 'service'
      ? item.details?.turnaround || item.condition
      : item.type === 'diy'
        ? item.details?.leadTime || item.condition
        : item.details?.usageDuration || item.condition;

  return (
    <article
      onClick={() => onSelect(item)}
      className="group cursor-pointer overflow-hidden rounded-xl border border-borderSubtle bg-surface shadow-[var(--shadow-sm)] flex flex-col transition-colors duration-150 ease-unslop hover:border-borderStrong active:scale-[0.99]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surfaceAlt">
        <img
          src={item.image}
          alt={item.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        {isSoldOut2hand ? (
          <span
            className={`absolute inline-flex items-center rounded-md bg-overlayBg font-medium text-overlayInk backdrop-blur-sm ${
              compact ? 'left-2 top-2 px-1.5 py-0.5 text-[11px]' : 'left-3 top-3 px-2 py-0.5 text-[11px]'
            }`}
          >
            {compact ? 'Đã đặt' : 'Đã có người đặt'}
          </span>
        ) : (
          Number(item.price) > 200000 && (
            <span
              className={`absolute inline-flex items-center gap-1 rounded-md bg-overlayBg font-medium text-overlayInk backdrop-blur-sm ${
                compact ? 'left-2 top-2 px-1.5 py-0.5 text-[11px]' : 'left-3 top-3 px-2 py-0.5 text-[11px]'
              }`}
            >
              <ShieldCheck className="h-3 w-3 text-brandGreen shrink-0" strokeWidth={1.75} />
              {compact ? 'KnosPay' : 'KnosPay Escrow'}
            </span>
          )
        )}

        <button
          type="button"
          aria-pressed={isLiked}
          aria-label={isLiked ? `Bỏ tim ${item.title}` : `Tim ${item.title}`}
          onClick={(e) => {
            e.stopPropagation();
            if (onToggleFavorite) onToggleFavorite(item);
          }}
          className={`absolute z-10 inline-flex items-center justify-center bg-transparent p-1.5 transition-transform duration-150 ease-unslop hover:scale-110 active:scale-90 focus-visible:rounded-full ${
            compact ? 'right-1.5 top-1.5' : 'right-2.5 top-2.5'
          }`}
        >
          <Heart
            className={`${compact ? 'h-5 w-5' : 'h-[22px] w-[22px]'} transition-colors duration-150 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] ${
              isLiked
                ? 'fill-rose-500 text-rose-500'
                : 'fill-transparent text-white hover:text-rose-200'
            }`}
            strokeWidth={2}
          />
        </button>
      </div>

      <div className={`${compact ? 'p-2.5 space-y-2' : 'p-4 space-y-3'} flex-1 flex flex-col justify-between`}>
        <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
          <div className="flex items-center justify-between gap-1.5 text-xs">
            <span
              className={`rounded-md bg-surfaceAlt font-medium text-secondary truncate ${
                compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
              }`}
            >
              {TYPE_LABELS[item.type] || item.category}
            </span>
            <div className="flex items-center gap-1.5 text-muted shrink-0">
              {item.avgRating > 0 && (
                <span className="inline-flex items-center gap-0.5 font-mono text-[11px] tabular-nums text-secondary">
                  <Star className="h-3 w-3 text-warning" strokeWidth={1.5} />
                  {item.avgRating}
                </span>
              )}
              {item.verifiedSeller && (
                <span className="inline-flex items-center gap-0.5 font-medium text-positive text-[11px]">
                  <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {!compact && <span>HSSV</span>}
                </span>
              )}
            </div>
          </div>

          <h3
            className={`line-clamp-2 font-medium text-ink leading-snug ${
              compact ? 'text-[13px] min-h-[36px]' : 'text-[15px]'
            }`}
          >
            {item.title}
          </h3>

          <div className={`${compact ? 'space-y-0.5 text-[11px]' : 'space-y-1 text-xs'} text-muted`}>
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0`} strokeWidth={1.5} />
              <span className="truncate">{item.school}</span>
            </div>
            {!compact && item.sellerName && (
              <div className="flex items-center gap-1.5 truncate">
                <Store className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <Link
                  to={`/seller/${encodeURIComponent(item.sellerId || 'u-local')}${
                    item.sellerName ? `?seller=${encodeURIComponent(item.sellerName)}` : ''
                  }`}
                  onClick={(e) => e.stopPropagation()}
                  className="truncate text-secondary hover:text-accent hover:underline transition-colors"
                >
                  {item.sellerName}
                </Link>
              </div>
            )}
            {highlightDetail && !compact && (
              <div className="flex items-center gap-2 truncate">
                <Clock className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span className="truncate">{highlightDetail}</span>
              </div>
            )}
          </div>
        </div>

        <div
          className={`flex items-center justify-between gap-1.5 border-t border-borderSubtle ${
            compact ? 'pt-2' : 'pt-3'
          }`}
        >
          <span
            className={`font-mono font-medium tabular-nums text-ink truncate ${
              compact ? 'text-[13px]' : 'text-[15px]'
            }`}
          >
            {Number(item.price).toLocaleString('vi-VN')}₫
          </span>
          <span className="font-mono text-[11px] tabular-nums text-muted truncate">
            {remainingStock > 0 ? (compact ? `Còn ${remainingStock}` : `Còn ${remainingStock} sản phẩm`) : 'Hết hàng'}
          </span>
        </div>
      </div>
    </article>
  );
}
