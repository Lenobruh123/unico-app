import { useMemo, useState } from 'react';
import { ShieldCheck, TrendingUp, Wallet, ShoppingBag, Leaf, Truck, Recycle } from 'lucide-react';
import { calculateCampusEsgImpact } from '../utils/trustAndPricing';

const COLOR_POSITIVE = '#34C759';
const COLOR_WARNING = '#FBB040';
const COLOR_DANGER = '#F57B7B';
const COLOR_NEUTRAL = '#8E92A4';

function formatShortVnd(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1).replace('.', ',')}tr₫`;
  }
  if (n >= 1_000) {
    return `${Math.round(n / 1_000)}k₫`;
  }
  return `${n.toLocaleString('vi-VN')}₫`;
}

function formatDateShort(iso) {
  if (!iso) return 'Gần đây';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Gần đây';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function SemiGauge({ percent }) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const r = 28;
  const cx = 36;
  const cy = 34;
  const arcLen = Math.PI * r;
  const dashOffset = arcLen * (1 - clamped / 100);

  return (
    <svg
      viewBox="0 0 72 42"
      className="h-10 w-[72px] sm:h-11 sm:w-[78px] shrink-0 overflow-visible"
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
        stroke={COLOR_POSITIVE}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeDasharray={arcLen}
        strokeDashoffset={dashOffset}
        style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
    </svg>
  );
}

export default function AnalyticsBento({
  mode = 'seller',
  orders = [],
  listings = [],
  listingsCount = 0,
  knosPayFeeRate = 0.05,
  platformKnosPayRevenue = 0
}) {
  const [hoveredSegment, setHoveredSegment] = useState(null);
  const [hoveredPointIdx, setHoveredPointIdx] = useState(null);

  const isPlatform = mode === 'platform';
  const isSeller = mode === 'seller' || isPlatform;
  const useCatalogStats = isPlatform && orders.length === 0 && listings.length > 0;

  const stats = useMemo(() => {
    if (useCatalogStats) {
      const catBuckets = {
        secondhand: { id: '2hand', label: 'Đồ 2hand HSSV', color: COLOR_POSITIVE, count: 0, amount: 0 },
        service: { id: 'service', label: 'Dịch vụ HSSV', color: COLOR_WARNING, count: 0, amount: 0 },
        diy: { id: 'diy', label: 'Góc DIY & Thủ công', color: COLOR_DANGER, count: 0, amount: 0 },
        outOfStock: { id: 'soldout', label: 'Đã bán hết (2hand)', color: COLOR_NEUTRAL, count: 0, amount: 0 }
      };

      let totalGmv = 0;
      let totalCatalogValue = 0;
      let totalSold = 0;
      let activeListingsCount = 0;
      const schoolsSet = new Set();
      const byDayMap = new Map();

      const sortedListings = listings
        .slice()
        .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

      for (const item of sortedListings) {
        const price = Math.max(0, Number(item.price || 0));
        const sold = Math.max(0, Number(item.sold || 0));
        const is2hand = item.type === '2hand';
        const stock = is2hand ? (typeof item.stock === 'number' ? Math.max(0, item.stock) : 1) : 1;
        const isAvailable = !is2hand || stock > 0;

        const itemGmv = price * sold;
        const itemVal = price * Math.max(1, stock);
        totalGmv += itemGmv;
        totalCatalogValue += itemVal;
        totalSold += sold;
        if (isAvailable) activeListingsCount += 1;
        if (item.school) schoolsSet.add(item.school);

        if (is2hand && stock <= 0) {
          catBuckets.outOfStock.count += 1;
          catBuckets.outOfStock.amount += itemGmv || price;
        } else if (item.type === 'service') {
          catBuckets.service.count += 1;
          catBuckets.service.amount += itemGmv || price;
        } else if (item.type === 'diy') {
          catBuckets.diy.count += 1;
          catBuckets.diy.amount += itemGmv || price;
        } else {
          catBuckets.secondhand.count += 1;
          catBuckets.secondhand.amount += itemGmv || price;
        }

        const key = formatDateShort(item.createdAt);
        const cur = byDayMap.get(key) || { label: key, amount: 0, count: 0 };
        cur.amount += itemGmv || price;
        cur.count += 1;
        byDayMap.set(key, cur);
      }

      let series = Array.from(byDayMap.values()).slice(-8);
      if (series.length === 1) {
        series = [{ label: 'Trước đó', amount: 0, count: 0 }, series[0]];
      }
      const totalSeriesMoney = series.reduce((s, p) => s + p.amount, 0);
      const activeRate = listings.length > 0 ? Math.round((activeListingsCount / listings.length) * 100) : 0;
      const estimatedKnosPayFee = Math.round(totalGmv * knosPayFeeRate);

      return {
        buckets: [catBuckets.secondhand, catBuckets.service, catBuckets.diy, catBuckets.outOfStock],
        totalOrders: listings.length,
        completedCount: activeListingsCount,
        completionRate: activeRate,
        primaryMoney: totalGmv,
        escrowMoney: totalCatalogValue,
        escrowCount: schoolsSet.size,
        totalSold,
        estimatedKnosPayFee,
        series,
        totalSeriesMoney
      };
    }

    const getOrderValue = (o) =>
      isSeller
        ? Number(o.subtotal || o.totalAmount || 0)
        : Number(o.totalAmount || o.subtotal || 0);

    const buckets = {
      completed: { id: 'completed', label: isSeller ? 'Hoàn tất · đã giải ngân' : 'Đã hoàn tất', color: COLOR_POSITIVE, count: 0, amount: 0 },
      active: { id: 'active', label: 'KnosPay giữ hộ / Đang giao', color: COLOR_WARNING, count: 0, amount: 0 },
      awaiting: { id: 'awaiting', label: 'Chờ thanh toán', color: COLOR_NEUTRAL, count: 0, amount: 0 },
      issues: { id: 'issues', label: 'Khiếu nại / Đã hủy', color: COLOR_DANGER, count: 0, amount: 0 }
    };

    let primaryMoney = 0;
    let escrowMoney = 0;
    let escrowCount = 0;
    let completedCount = 0;

    for (const o of orders) {
      const val = getOrderValue(o);
      const st = o.status;

      if (st === 'completed' || st === 'paid') {
        buckets.completed.count += 1;
        buckets.completed.amount += val;
        completedCount += 1;
        primaryMoney += val;
      } else if (st === 'escrow_holding' || st === 'delivered' || st === 'confirmed_pickup') {
        buckets.active.count += 1;
        buckets.active.amount += val;
        if (!isSeller) primaryMoney += val;
        if (o.paymentMode === 'knospay_escrow' && (st === 'escrow_holding' || st === 'delivered')) {
          escrowMoney += val;
          escrowCount += 1;
        }
      } else if (st === 'awaiting_payment') {
        buckets.awaiting.count += 1;
        buckets.awaiting.amount += val;
      } else {
        buckets.issues.count += 1;
        buckets.issues.amount += val;
      }
    }

    const totalOrders = orders.length;
    const completionRate = totalOrders > 0 ? Math.round((completedCount / totalOrders) * 100) : 0;

    // Group chronological cashflow by date (excluding cancelled)
    const nonCancelled = orders
      .filter((o) => o.status !== 'cancelled')
      .slice()
      .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

    const byDayMap = new Map();
    for (const o of nonCancelled) {
      const key = formatDateShort(o.createdAt);
      const cur = byDayMap.get(key) || { label: key, amount: 0, count: 0 };
      cur.amount += getOrderValue(o);
      cur.count += 1;
      byDayMap.set(key, cur);
    }

    let series = Array.from(byDayMap.values()).slice(-8);
    if (series.length === 1) {
      series = [{ label: 'Trước đó', amount: 0, count: 0 }, series[0]];
    }

    const totalSeriesMoney = series.reduce((s, p) => s + p.amount, 0);

    return {
      buckets: [buckets.completed, buckets.active, buckets.awaiting, buckets.issues],
      totalOrders,
      completedCount,
      completionRate,
      primaryMoney,
      escrowMoney,
      escrowCount,
      totalSold: totalOrders,
      estimatedKnosPayFee: platformKnosPayRevenue,
      series,
      totalSeriesMoney
    };
  }, [orders, listings, isSeller, useCatalogStats, knosPayFeeRate, platformKnosPayRevenue]);

  // Donut geometry
  const donutData = useMemo(() => {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const total = stats.totalOrders;
    let accOffset = 0;

    const segments = stats.buckets
      .filter((b) => b.count > 0)
      .map((b) => {
        const ratio = total > 0 ? b.count / total : 0;
        const rawLen = ratio * circumference;
        const gap = stats.buckets.filter((x) => x.count > 0).length > 1 ? 4 : 0;
        const segLen = Math.max(0, rawLen - gap);
        const offset = -accOffset;
        accOffset += rawLen;
        return {
          ...b,
          ratio,
          percent: Math.round(ratio * 100),
          dashArray: `${segLen.toFixed(2)} ${(circumference - segLen).toFixed(2)}`,
          dashOffset: offset.toFixed(2)
        };
      });

    return { radius, circumference, segments };
  }, [stats.buckets, stats.totalOrders]);

  // Area chart geometry
  const chartGeometry = useMemo(() => {
    const W = 340;
    const H = 128;
    const padX = 12;
    const padTop = 16;
    const padBottom = 10;
    const innerW = W - padX * 2;
    const innerH = H - padTop - padBottom;

    const maxVal = Math.max(1, ...stats.series.map((p) => p.amount));
    const pts = stats.series.map((p, i) => {
      const x = stats.series.length > 1 ? padX + (i / (stats.series.length - 1)) * innerW : padX + innerW / 2;
      const y = padTop + innerH - (p.amount / maxVal) * innerH;
      return { ...p, x, y };
    });

    const linePath = buildSmoothPath(pts);
    const areaPath =
      pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(H - padBottom).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(H - padBottom).toFixed(1)} Z`
        : '';

    return { W, H, padBottom, pts, linePath, areaPath };
  }, [stats.series]);

  const activeDonutSeg = hoveredSegment
    ? donutData.segments.find((s) => s.id === hoveredSegment) || null
    : null;

  const activePoint =
    hoveredPointIdx !== null && chartGeometry.pts[hoveredPointIdx]
      ? chartGeometry.pts[hoveredPointIdx]
      : null;

  const esg = useMemo(
    () => calculateCampusEsgImpact({ orders, listings, useCatalogStats }),
    [orders, listings, useCatalogStats]
  );

  const gradId = `unicoAreaGrad-${mode}`;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Tier 1: 4 KPI Cards highlighting money & orders */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* KPI 1: Primary Money */}
        <div className="relative overflow-hidden rounded-xl bg-surface p-3.5 sm:p-4 shadow-[var(--shadow-sm)]">
          <div
            className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-15 blur-xl"
            style={{ backgroundColor: COLOR_POSITIVE }}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-medium text-muted">
              {useCatalogStats
                ? 'GMV toàn sàn ước tính'
                : isPlatform
                  ? 'Doanh thu toàn sàn'
                  : isSeller
                    ? 'Doanh thu đã nhận'
                    : 'Tổng chi tiêu'}
            </span>
            <Wallet className="h-3.5 w-3.5 shrink-0 text-positive" strokeWidth={1.8} />
          </div>
          <div className="mt-1.5 sm:mt-2 font-mono text-lg sm:text-2xl font-semibold tabular-nums text-ink truncate">
            {stats.primaryMoney.toLocaleString('vi-VN')}₫
          </div>
          <div className="mt-1 text-[11px] text-positive font-medium truncate">
            {isSeller
              ? `Phí KnosPay (${Math.round(knosPayFeeRate * 100)}%): ${(useCatalogStats ? stats.estimatedKnosPayFee : platformKnosPayRevenue).toLocaleString('vi-VN')}₫`
              : `${stats.completedCount} đơn đã hoàn tất`}
          </div>
        </div>

        {/* KPI 2: KnosPay Escrow / Catalog Value */}
        <div className="relative overflow-hidden rounded-xl bg-surface p-3.5 sm:p-4 shadow-[var(--shadow-sm)]">
          <div
            className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-15 blur-xl"
            style={{ backgroundColor: COLOR_WARNING }}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-medium text-muted">
              {useCatalogStats ? 'Giá trị hàng niêm yết' : isSeller ? 'KnosPay giữ hộ' : 'KnosPay bảo vệ'}
            </span>
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.8} />
          </div>
          <div className="mt-1.5 sm:mt-2 font-mono text-lg sm:text-2xl font-semibold tabular-nums text-warning truncate">
            {stats.escrowMoney.toLocaleString('vi-VN')}₫
          </div>
          <div className="mt-1 text-[11px] text-muted truncate">
            {useCatalogStats
              ? `Phủ sóng ${stats.escrowCount} trường THPT & ĐH`
              : stats.escrowCount > 0
                ? `${stats.escrowCount} đơn đang giữ tiền`
                : 'Không có tiền đang giữ'}
          </div>
        </div>

        {/* KPI 3: Completion Rate with Semi-Circular Gauge */}
        <div className="rounded-xl bg-surface p-3.5 sm:p-4 shadow-[var(--shadow-sm)] flex flex-col justify-between">
          <div className="text-[11px] sm:text-xs font-medium text-muted">
            {useCatalogStats ? 'Tỷ lệ tin còn sẵn' : isPlatform ? 'Tỷ lệ hoàn tất đơn' : isSeller ? 'Tỷ lệ hoàn tất bán' : 'Tỷ lệ giao dịch xong'}
          </div>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-xl sm:text-2xl font-semibold tabular-nums text-ink">
                {stats.completionRate}%
              </div>
              <div className="mt-0.5 text-[11px] text-muted truncate">
                {stats.completedCount}/{stats.totalOrders} {useCatalogStats ? 'tin' : 'đơn'}
              </div>
            </div>
            <SemiGauge percent={stats.completionRate} />
          </div>
        </div>

        {/* KPI 4: Total Orders / Sold Volume */}
        <div className="rounded-xl bg-surface p-3.5 sm:p-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-medium text-muted">
              {useCatalogStats ? 'Lượt giao dịch toàn sàn' : isPlatform ? 'Tổng đơn toàn sàn' : isSeller ? 'Đơn bán nhận được' : 'Tổng đơn đã đặt'}
            </span>
            <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-secondary" strokeWidth={1.8} />
          </div>
          <div className="mt-1.5 sm:mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-ink">
            {(useCatalogStats ? stats.totalSold : stats.totalOrders).toLocaleString('vi-VN')}
          </div>
          <div className="mt-1 text-[11px] text-muted truncate">
            {isSeller
              ? `${listingsCount} tin đang đăng bán`
              : `${stats.buckets[1].count + stats.buckets[2].count} đơn đang xử lý`}
          </div>
        </div>
      </div>

      {/* Tier 2: Bento Visual Charts (Donut hidden on mobile to keep scrolling compact) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
        {/* Secondary Chart: Donut Breakdown (md+ only) */}
        <div className="hidden md:flex lg:col-span-7 flex-col justify-between rounded-xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-medium text-ink">
                {useCatalogStats ? 'Phân bổ nhóm hàng toàn sàn' : isPlatform ? 'Tổng quan đơn toàn sàn' : isSeller ? 'Tổng quan đơn bán' : 'Phân bổ đơn mua'}
              </h2>
              <p className="text-[11px] text-muted">
                Di chuột vào từng phần để xem tỷ trọng và giá trị
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-muted">
                {useCatalogStats ? 'Tổng giá trị phân bổ' : isSeller ? 'Tổng giá trị đơn' : 'Tổng giá trị giao dịch'}
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums text-ink">
                {stats.buckets.reduce((s, b) => s + b.amount, 0).toLocaleString('vi-VN')}₫
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* SVG Donut */}
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
                <circle
                  cx="66"
                  cy="66"
                  r={donutData.radius}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeWidth="15"
                />
                {donutData.segments.map((seg) => {
                  const isDimmed = hoveredSegment && hoveredSegment !== seg.id;
                  return (
                    <circle
                      key={seg.id}
                      cx="66"
                      cy="66"
                      r={donutData.radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={hoveredSegment === seg.id ? 17 : 15}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      opacity={isDimmed ? 0.32 : 1}
                      className="cursor-pointer transition-all duration-200"
                      onMouseEnter={() => setHoveredSegment(seg.id)}
                      onMouseLeave={() => setHoveredSegment(null)}
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                <span className="font-mono text-xl font-semibold tabular-nums text-ink">
                  {activeDonutSeg ? `${activeDonutSeg.percent}%` : stats.totalOrders}
                </span>
                <span className="text-[10px] text-muted leading-tight mt-0.5 line-clamp-1">
                  {activeDonutSeg
                    ? `${activeDonutSeg.count} ${useCatalogStats ? 'tin' : 'đơn'}`
                    : useCatalogStats
                      ? 'Tổng tin'
                      : 'Tổng đơn'}
                </span>
              </div>
            </div>

            {/* 2-Column Legend */}
            <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3">
              {stats.buckets.map((b) => {
                const active = hoveredSegment === b.id;
                return (
                  <div
                    key={b.id}
                    onMouseEnter={() => b.count > 0 && setHoveredSegment(b.id)}
                    onMouseLeave={() => setHoveredSegment(null)}
                    className={`rounded-lg p-2 transition-colors ${active ? 'bg-surfaceAlt/80' : 'hover:bg-surfaceAlt/40'} ${b.count > 0 ? 'cursor-pointer' : 'opacity-60'}`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-secondary">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: b.color }}
                      />
                      <span className="truncate">{b.label}</span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-ink">
                        {b.amount.toLocaleString('vi-VN')}₫
                      </span>
                      <span className="text-[11px] tabular-nums text-muted shrink-0">
                        {b.count} {useCatalogStats ? 'tin' : 'đơn'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Primary Chart: Smooth Area/Line Cashflow (Visible on both Mobile & Desktop) */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <TrendingUp className="h-3.5 w-3.5 text-positive" strokeWidth={1.8} />
                <span>
                  {useCatalogStats
                    ? 'Biểu đồ giá trị sàn theo ngày'
                    : isPlatform
                      ? 'Biểu đồ dòng tiền toàn sàn'
                      : isSeller
                        ? 'Biểu đồ dòng tiền bán'
                        : 'Biểu đồ chi tiêu theo ngày'}
                </span>
              </div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-semibold tabular-nums text-ink truncate">
                {(activePoint ? activePoint.amount : stats.totalSeriesMoney).toLocaleString('vi-VN')}₫
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="rounded-md bg-positiveSoft px-2 py-0.5 text-[11px] font-medium tabular-nums text-positive">
                {activePoint ? activePoint.label : `${stats.series.length} mốc`}
              </div>
              {activePoint && (
                <div className="mt-0.5 text-[10px] text-muted">
                  {activePoint.count} {useCatalogStats ? 'tin đăng' : 'đơn hàng'}
                </div>
              )}
            </div>
          </div>

          <div className="mt-3">
            {chartGeometry.pts.length === 0 ? (
              <div className="flex h-[128px] items-center justify-center rounded-lg bg-surfaceAlt/40 text-xs text-muted">
                Chưa có giao dịch để hiển thị biểu đồ
              </div>
            ) : (
              <div className="relative">
                <svg
                  viewBox={`0 0 ${chartGeometry.W} ${chartGeometry.H}`}
                  className="h-[124px] w-full overflow-visible"
                  onMouseLeave={() => setHoveredPointIdx(null)}
                >
                  <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLOR_POSITIVE} stopOpacity="0.34" />
                      <stop offset="100%" stopColor={COLOR_POSITIVE} stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Subtle horizontal gridlines */}
                  {[0.25, 0.6, 0.92].map((ratio, idx) => (
                    <line
                      key={idx}
                      x1="0"
                      x2={chartGeometry.W}
                      y1={chartGeometry.H * ratio}
                      y2={chartGeometry.H * ratio}
                      stroke="currentColor"
                      strokeOpacity="0.07"
                      strokeDasharray="3 4"
                    />
                  ))}

                  {chartGeometry.areaPath && (
                    <path d={chartGeometry.areaPath} fill={`url(#${gradId})`} />
                  )}
                  {chartGeometry.linePath && (
                    <path
                      d={chartGeometry.linePath}
                      fill="none"
                      stroke={COLOR_POSITIVE}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {chartGeometry.pts.map((pt, idx) => {
                    const isHovered = hoveredPointIdx === idx;
                    return (
                      <g key={`${pt.label}-${idx}`}>
                        {isHovered && (
                          <line
                            x1={pt.x}
                            x2={pt.x}
                            y1={10}
                            y2={chartGeometry.H - chartGeometry.padBottom}
                            stroke={COLOR_POSITIVE}
                            strokeOpacity="0.35"
                            strokeDasharray="2 3"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? 5 : 3}
                          fill={isHovered ? COLOR_POSITIVE : 'var(--bg-surface)'}
                          stroke={COLOR_POSITIVE}
                          strokeWidth="2"
                          className="transition-all duration-150"
                        />
                        {/* Wide invisible hover target */}
                        <rect
                          x={pt.x - 18}
                          y={0}
                          width={36}
                          height={chartGeometry.H}
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredPointIdx(idx)}
                        />
                      </g>
                    );
                  })}
                </svg>

                <div className="mt-1 flex items-center justify-between text-[10px] tabular-nums text-muted">
                  <span>{stats.series[0]?.label}</span>
                  {stats.series.length > 2 && (
                    <span>{stats.series[Math.floor(stats.series.length / 2)]?.label}</span>
                  )}
                  <span>
                    {stats.series[stats.series.length - 1]?.label} · {formatShortVnd(stats.series[stats.series.length - 1]?.amount)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tier 3: Campus ESG Impact & Student Savings (Admin & Seller Dashboard only) */}
      {isSeller && (
      <div className="rounded-xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-positiveSoft text-positive">
              <Leaf className="h-3.5 w-3.5" strokeWidth={1.9} />
            </div>
            <div>
              <h3 className="text-sm font-medium text-ink">
                Tác động Xanh &amp; Tiết kiệm HSSV (Campus ESG)
              </h3>
              <p className="text-[11px] text-muted">
                Ước tính mô phỏng: đồ 2hand ≈ 55% giá mới · 20.000₫ phí ship/đơn nội khu
              </p>
            </div>
          </div>
          <span className="rounded-md bg-surfaceAlt px-2 py-0.5 text-[11px] font-medium text-secondary">
            {esg.dataSourceLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-borderSubtle border-t border-borderSubtle pt-3">
          <div className="py-2 sm:py-0 sm:pr-4 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>Tiền HSSV tiết kiệm (2hand)</span>
              <Wallet className="h-3.5 w-3.5 text-positive" strokeWidth={1.8} />
            </div>
            <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-positive">
              {esg.studentMoneySaved.toLocaleString('vi-VN')}₫
            </div>
            <div className="text-[11px] text-muted">
              Từ {esg.reusedItemsCount} món 2hand đã trao đổi
            </div>
          </div>

          <div className="py-2 sm:py-0 sm:px-4 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>Phí ship tiết kiệm (0₫ nội khu)</span>
              <Truck className="h-3.5 w-3.5 text-warning" strokeWidth={1.8} />
            </div>
            <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-ink">
              {esg.shippingMoneySaved.toLocaleString('vi-VN')}₫
            </div>
            <div className="text-[11px] text-muted">
              {esg.completedPickupOrders} lượt giao nhận tại trường / KTX
            </div>
          </div>

          <div className="py-2 sm:py-0 sm:pl-4 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>CO₂ ước tính tránh phát thải</span>
              <Recycle className="h-3.5 w-3.5 text-positive" strokeWidth={1.8} />
            </div>
            <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-positive">
              {esg.co2SavedKg.toLocaleString('vi-VN')} kg
            </div>
            <div className="text-[11px] text-muted">
              Sách ~1,0 kg · Điện tử ~3,5 kg · Khác ~0,8 kg
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
