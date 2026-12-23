import { BadgeCheck, ShieldCheck, ShoppingBag, Star, AlertTriangle } from 'lucide-react';

export default function TrustScoreCard({ trust, title = 'Hồ sơ uy tín nội khu UniCo', compact = false }) {
  if (!trust) return null;
  const { score, tier, breakdown } = trust;

  const toneBadgeClass =
    tier.tone === 'positive'
      ? 'bg-positiveSoft text-positive'
      : tier.tone === 'accent'
        ? 'bg-accentSoft text-ink'
        : 'bg-surfaceAlt text-secondary';

  const barColorClass =
    tier.tone === 'positive'
      ? 'bg-positive'
      : tier.tone === 'accent'
        ? 'bg-accent'
        : 'bg-muted';

  const rows = [
    {
      label: 'Xác thực HSSV (eKYC / .edu)',
      value: breakdown.verified ? `+${breakdown.verifiedScore}/35đ` : '0/35đ',
      note: breakdown.verified ? 'Đã xác thực' : 'Chưa xác thực',
      ok: breakdown.verified,
      icon: BadgeCheck
    },
    {
      label: 'Đánh giá người mua',
      value: `+${breakdown.ratingScore}/30đ`,
      note: breakdown.hasReviews ? `${breakdown.avgRating}/5 (${breakdown.reviewCount} lượt)` : 'Mặc định 15đ (chưa có đánh giá)',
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
      label: 'Không tranh chấp mở',
      value: `+${breakdown.disputeScore}/10đ`,
      note: breakdown.disputedCount > 0 ? `${breakdown.disputedCount} đơn đang khiếu nại` : '0 đơn tranh chấp',
      ok: breakdown.disputedCount === 0,
      icon: breakdown.disputedCount > 0 ? AlertTriangle : ShieldCheck
    }
  ];

  return (
    <div className={`rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] ${compact ? 'p-3.5 space-y-2.5' : 'p-4 sm:p-5 space-y-3'}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="h-4 w-4 shrink-0 text-positive" strokeWidth={1.8} />
          <span className="text-xs sm:text-sm font-medium text-ink truncate">{title}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${toneBadgeClass}`}>
            {tier.label}
          </span>
          <span className="font-mono text-base font-semibold tabular-nums text-ink">
            {score}<span className="text-xs font-normal text-muted">/100</span>
          </span>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-surfaceAlt">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
          style={{ width: `${Math.max(4, Math.min(100, score))}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="flex items-center justify-between gap-2 rounded-xl bg-surfaceAlt/60 px-3 py-2 text-[11px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${row.ok ? 'text-positive' : 'text-muted'}`}
                  strokeWidth={1.7}
                />
                <div className="min-w-0">
                  <div className="font-medium text-ink truncate">{row.label}</div>
                  <div className="text-[10px] text-muted truncate">{row.note}</div>
                </div>
              </div>
              <span className="font-mono font-medium tabular-nums text-secondary shrink-0">
                {row.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
