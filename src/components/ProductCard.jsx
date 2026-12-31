import SchoolLogoBadge from './SchoolLogoBadge';
import { memo } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Star, ShieldCheck, Clock, Store, Recycle, Briefcase, Palette } from 'lucide-react';
import { LikeButton } from './MotionPrimitives';
import { useStore } from '../context/StoreContext';
import { calculateListingTrust } from '../utils/trustAndPricing';

const PILLAR_META = {
  '2hand': {
    label: 'Đồ 2hand',
    Icon: Recycle,
    badgeClass: 'bg-brandGreen/20 text-[#2E6B1E] dark:bg-brandGreen/15 dark:text-brandGreen'
  },
  service: {
    label: 'Dịch vụ HSSV',
    Icon: Briefcase,
    badgeClass: 'bg-brandAmber/20 text-[#9A5600] dark:bg-brandAmber/15 dark:text-brandAmber'
  },
  diy: {
    label: 'Góc DIY',
    Icon: Palette,
    badgeClass: 'bg-brandCoral/20 text-[#A83232] dark:bg-brandCoral/15 dark:text-brandCoral'
  }
};

function ContactBubbleIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5.2 4.5H18.8C20.29 4.5 21.5 5.71 21.5 7.2V14.8C21.5 16.29 20.29 17.5 18.8 17.5H9.2L4.5 21V17.5H5.2C3.71 17.5 2.5 16.29 2.5 14.8V7.2C2.5 5.71 3.71 4.5 5.2 4.5Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.75 9.6H16.25M7.75 13H12.75"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ProductCard({ item, onSelect, onContact, isLiked = false, onToggleFavorite, compact = false, isNew = false }) {
  const { isAuthenticated, user } = useStore();
  const remainingStock = typeof item.stock === 'number' ? item.stock : 1;
  const isSoldOut2hand = item.type === '2hand' && remainingStock <= 0;
  const isOwnListing = Boolean(isAuthenticated && user?.id && item.sellerId === user.id);
  const trust = calculateListingTrust(item);
  const pillar = PILLAR_META[item.type];
  const PillarIcon = pillar?.Icon || null;
  const highlightDetail =
    item.type === 'service'
      ? item.details?.turnaround || item.condition
      : item.type === 'diy'
        ? item.details?.leadTime || item.condition
        : item.details?.usageDuration || item.condition;

  return (
    <article
      onClick={() => onSelect(item)}
      className="group cursor-pointer overflow-hidden rounded-xl bg-surface/95 shadow-[var(--shadow-sm)] flex flex-col transition-all duration-150 ease-unslop hover:bg-surface hover:shadow-[var(--shadow-float)] active:scale-[0.99]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surfaceAlt">
        <img
          src={item.image}
          alt={item.title}
          className="h-full w-full object-cover"
          loading="lazy" decoding="async"
        />
        <div
          className={`absolute flex flex-wrap items-center gap-1 max-w-[calc(100%-3rem)] ${
            compact ? 'left-2 top-2' : 'left-3 top-3'
          }`}
        >
          {isSoldOut2hand ? (
            <span
              className={`inline-flex items-center rounded-md bg-overlayBg font-medium text-overlayInk backdrop-blur-sm ${
                compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-[11px]'
              }`}
            >
              {compact ? 'Đã đặt' : 'Đã có người đặt'}
            </span>
          ) : (
            <>
              {isNew && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md bg-overlayBg font-medium text-overlayInk backdrop-blur-sm ${
                    compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-[11px]'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-brandGreen shrink-0" aria-hidden="true" />
                  Mới
                </span>
              )}
              {Number(item.price) > 200000 && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md bg-overlayBg font-medium text-overlayInk backdrop-blur-sm ${
                    compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-[11px]'
                  }`}
                >
                  <ShieldCheck className="h-3 w-3 text-brandGreen shrink-0" strokeWidth={1.75} />
                  {compact ? 'KnosPay' : 'Nên dùng KnosPay'}
                </span>
              )}
            </>
          )}
        </div>

        {isAuthenticated && onToggleFavorite && (
          <LikeButton
            liked={isLiked}
            compact={compact}
            ariaLabel={isLiked ? `Bỏ tim ${item.title}` : `Tim ${item.title}`}
            onToggle={() => {
              onToggleFavorite(item);
            }}
            className={`absolute z-10 ${compact ? 'right-1.5 top-1.5' : 'right-2.5 top-2.5'}`}
          />
        )}
      </div>

      <div className={`${compact ? 'p-2.5 space-y-2' : 'p-4 space-y-3'} flex-1 flex flex-col justify-between`}>
        <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
          <div className="flex items-center justify-between gap-1.5 text-xs">
            <span
              className={`inline-flex items-center gap-1 rounded-md font-medium truncate ${
                pillar?.badgeClass || 'bg-surfaceAlt text-secondary'
              } ${compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'}`}
            >
              {PillarIcon && (
                <PillarIcon className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} strokeWidth={1.75} />
              )}
              <span className="truncate">{pillar?.label || item.category}</span>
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
              {item.sellerName && (
                <span
                  title={`Điểm uy tín nội khu UniCo: ${trust.score}/100 (${trust.tier.label})`}
                  className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[10px] font-medium tabular-nums ${
                    trust.tier.tone === 'positive'
                      ? 'bg-positiveSoft text-positive'
                      : trust.tier.tone === 'accent'
                        ? 'bg-accentSoft text-ink'
                        : 'bg-surfaceAlt text-muted'
                  }`}
                >
                  {trust.score}
                </span>
              )}
            </div>
          </div>

          <h3
            className={`line-clamp-2 font-medium text-ink leading-snug ${
              compact ? 'text-[0.8125rem] min-h-[2.25rem]' : 'text-[0.9375rem]'
            }`}
          >
            {item.title}
          </h3>

          <div className={`${compact ? 'space-y-0.5 text-[0.6875rem]' : 'space-y-1 text-xs'} text-muted`}>
            <div className="flex items-center gap-1.5 truncate">
              <SchoolLogoBadge school={item.school} size={compact ? 'xs' : 'sm'} />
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
          className={`flex items-center justify-between min-w-0 rounded-lg bg-surfaceAlt/80 ${
            compact ? 'gap-1.5 px-2 py-1.5' : 'gap-2 px-3 py-2'
          }`}
        >
          <span
            className={`font-mono font-semibold tabular-nums tracking-tight text-[#D94848] dark:text-[#FF8282] min-w-0 truncate ${
              compact ? 'text-[0.875rem]' : 'text-[1.125rem]'
            }`}
          >
            {Number(item.price).toLocaleString('vi-VN')}₫
          </span>

          {isOwnListing ? (
            <span className="text-[10px] sm:text-[11px] font-medium text-muted shrink-0">
              Tin của bạn
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onContact) onContact(item);
                else onSelect?.(item);
              }}
              title="Liên hệ người bán"
              aria-label={`Liên hệ người bán ${item.title}`}
              className={`inline-flex items-center justify-center rounded-md bg-surface font-medium text-ink shadow-sm hover:bg-ink hover:text-canvas dark:hover:bg-ink dark:hover:text-canvas transition-colors shrink-0 ${
                compact ? 'h-7 w-7 p-0' : 'gap-1 px-2.5 py-1 text-xs'
              }`}
            >
              <ContactBubbleIcon className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} />
              {!compact && <span>Liên hệ</span>}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default memo(ProductCard);
