import { BadgeCheck, MapPin, ShoppingCart, Star, ShieldCheck, Clock } from 'lucide-react';

const TYPE_LABELS = {
  '2hand': 'Đồ 2hand',
  service: 'Dịch vụ HSSV',
  diy: 'Góc DIY'
};

export default function ProductCard({ item, onSelect, onAddToCart, compact = false }) {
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
            className={`absolute inline-flex items-center rounded-md bg-[#1F1B16]/85 font-medium text-[#FDFBF7] ${
              compact ? 'left-2 top-2 px-1.5 py-0.5 text-[10px]' : 'left-3 top-3 px-2 py-0.5 text-[11px]'
            }`}
          >
            {compact ? 'Đã đặt' : 'Đã có người đặt'}
          </span>
        ) : (
          Number(item.price) > 200000 && (
            <span
              className={`absolute inline-flex items-center gap-1 rounded-md bg-[#1F1B16]/85 font-medium text-[#FDFBF7] ${
                compact ? 'left-2 top-2 px-1.5 py-0.5 text-[10px]' : 'left-3 top-3 px-2 py-0.5 text-[11px]'
              }`}
            >
              <ShieldCheck className="h-3 w-3 text-emerald-400 shrink-0" strokeWidth={1.5} />
              {compact ? 'KnosPay' : 'KnosPay Escrow'}
            </span>
          )
        )}
      </div>

      <div className={`${compact ? 'p-2.5 space-y-2' : 'p-4 space-y-3'} flex-1 flex flex-col justify-between`}>
        <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
          <div className="flex items-center justify-between gap-1.5 text-xs">
            <span
              className={`rounded-md bg-surfaceAlt font-medium text-secondary truncate ${
                compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs'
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
          <div className="flex flex-col gap-0.5 min-w-0">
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
          <button
            type="button"
            disabled={isSoldOut2hand}
            aria-label={isSoldOut2hand ? 'Hết hàng' : `Thêm ${item.title} vào giỏ`}
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(item, 1);
            }}
            className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-lg text-xs font-medium transition-colors duration-150 ease-unslop active:scale-[0.97] ${
              compact ? 'h-9 w-9 px-0' : 'h-8 px-3'
            } ${
              isSoldOut2hand
                ? 'bg-surfaceAlt text-muted cursor-not-allowed opacity-60'
                : 'border border-borderSubtle bg-surfaceAlt text-ink hover:border-borderStrong hover:bg-accent hover:text-white hover:border-accent'
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" strokeWidth={1.5} />
            {!compact && <span>{isSoldOut2hand ? 'Hết hàng' : 'Thêm'}</span>}
          </button>
        </div>
      </div>
    </article>
  );
}
