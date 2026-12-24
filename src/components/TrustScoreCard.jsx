import { AlertTriangle, BadgeCheck, ShieldCheck, ShoppingBag, Star } from 'lucide-react';

const COLOR_POSITIVE = '#34C759';
const COLOR_WARNING = '#FBB040';
const COLOR_NEUTRAL = '#8E92A4';

function TrustSemiGauge({ score, strokeColor, compact = false }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const r = 28;
  const cx = 36;
  const cy = 34;
  const arcLen = Math.PI * r;
  const dashOffset = arcLen * (1 - clamped / 100);

  return (
    <svg
      viewBox="0 0 72 42"
      className={`${compact ? 'h-9 w-[66px]' : 'h-10 w-[74px] sm:h-11 sm:w-[80px]'} shrink-0 overflow-visible`}
      aria-hidden="true"
    >
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.12"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        stroke={strokeColor}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeDasharray={arcLen}
        strokeDashoffset={dashOffset}
        style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
    </svg>
  );
}

export default function TrustScoreCard({ trust, title = 'Hồ sơ uy tín nội khu UniCo', compact = false }) {
  if (!trust) return null;
  const { score, tier, breakdown } = trust;

  const toneBadgeClass =
    tier.tone === 'positive'
      ? 'bg-positiveSoft text-positive'
      : tier.tone === 'accent'
        ? 'bg-accentSoft text-ink'
        : 'bg-surfaceAlt text-secondary';

  const gaugeColor =
    tier.tone === 'positive'
      ? COLOR_POSITIVE
      : tier.tone === 'accent'
        ? COLOR_WARNING
        : COLOR_NEUTRAL;

  const rows = [
    {
      label: 'Xác thực HSSV',
      value: breakdown.verified ? `+${breakdown.verifiedScore}/35đ` : '0/35đ',
      note: breakdown.verified ? 'Đã xác thực eKYC / .edu' : 'Chưa xác thực',
      ok: breakdown.verified,
      icon: BadgeCheck
    },
    {
      label: 'Đánh giá người mua',
      value: `+${breakdown.ratingScore}/30đ`,
      note: breakdown.hasReviews ? `${breakdown.avgRating}/5 (${breakdown.reviewCount} lượt)` : 'Chưa có đánh giá',
      ok: breakdown.ratingScore >= 20,
      icon: Star
    },
    {
      label: 'Giao dịch hoàn tất',
      value: `+${breakdown.txScore}/25đ`,
      note: `${breakdown.completedOrSoldCount} lượt đã bán/xong`,
      ok: breakdown.completedOrSoldCount > 0,
      icon: ShoppingBag
    },
    {
      label: 'Tranh chấp mở',
      value: `+${breakdown.disputeScore}/10đ`,
      note: breakdown.disputedCount > 0 ? `${breakdown.disputedCount} đơn khiếu nại` : '0 đơn tranh chấp',
      ok: breakdown.disputedCount === 0,
      icon: breakdown.disputedCount > 0 ? AlertTriangle : ShieldCheck
    }
  ];

  return (
    <div
      className={`rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] ${
        compact
          ? 'p-3.5 space-y-2.5'
          : 'p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3.5 lg:gap-5'
      }`}
    >
      {/* Left / Top summary with SemiGauge */}
      <div
        className={`flex items-center justify-between gap-3 ${
          compact ? '' : 'lg:w-[238px] lg:shrink-0 lg:pr-4 lg:border-r lg:border-surfaceAlt'
        }`}
      >
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-positive" strokeWidth={1.8} />
            <span className="truncate">{title}</span>
          </div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-xl sm:text-2xl font-semibold tabular-nums leading-none text-ink">
              {score}
              <span className="text-xs font-normal text-muted">/100</span>
            </span>
            <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${toneBadgeClass}`}>
              {tier.label}
            </span>
          </div>
        </div>

        <TrustSemiGauge score={score} strokeColor={gaugeColor} compact={compact} />
      </div>

      {/* Right / Bottom 4-criterion breakdown */}
      <div className={`grid flex-1 ${compact ? 'grid-cols-1 sm:grid-cols-2 gap-1.5' : 'grid-cols-1 sm:grid-cols-2 gap-2'}`}>
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="flex items-center justify-between gap-2 rounded-xl bg-surfaceAlt/60 px-2.5 py-1.5 text-[11px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${row.ok ? 'text-positive' : 'text-muted'}`}
                  strokeWidth={1.7}
                />
                <div className="min-w-0 leading-tight">
                  <div className="font-medium text-ink truncate">{row.label}</div>
                  <div className="text-[10px] text-muted truncate">{row.note}</div>
                </div>
              </div>
              <span className="font-mono text-[11px] font-medium tabular-nums text-secondary shrink-0">
                {row.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
