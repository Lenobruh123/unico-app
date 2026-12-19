import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Clock,
  GraduationCap,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
  AlertTriangle,
  PackageCheck,
  Wallet
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { normalizeAssetUrl } from '../services/api';

const STATUS_SHORT = {
  awaiting_payment: 'Chờ thanh toán',
  confirmed_pickup: 'Đã hẹn nhận tại trường',
  escrow_holding: 'KnosPay đang giữ tiền',
  paid: 'Đã thanh toán',
  delivered: 'Đã bàn giao',
  completed: 'Hoàn tất & giải ngân',
  disputed: 'Đang khiếu nại',
  cancelled: 'Đã hủy đơn'
};

function formatShortTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

export default function RightContextRail() {
  const location = useLocation();
  const navigate = useNavigate();
  const { allListings, orders, messages, user, isAuthenticated, filters, setFilters } = useStore();

  const path = location.pathname;
  const isHome = path === '/';
  const isDashboard = path === '/seller-center' || path === '/orders';

  // Home data: Top schools & latest listings
  const topSchools = useMemo(() => {
    if (!isHome) return [];
    const map = new Map();
    for (const item of allListings) {
      const sc = String(item.school || '').trim();
      if (!sc) continue;
      map.set(sc, (map.get(sc) || 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));
  }, [isHome, allListings]);

  const latestListings = useMemo(() => {
    if (!isHome) return [];
    return [...allListings]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 4);
  }, [isHome, allListings]);

  // Dashboard data: Relevant orders, notifications, activities, recent chats
  const relevantOrders = useMemo(() => {
    if (!isDashboard || !isAuthenticated || !user?.id) return [];
    if (path === '/orders') {
      return orders.filter((o) => o.buyerId === user.id);
    }
    const myListingIds = new Set(allListings.filter((l) => l.sellerId === user.id).map((l) => l.id));
    return orders.filter((o) => {
      if (Array.isArray(o.sellerIds) && o.sellerIds.length > 0) return o.sellerIds.includes(user.id);
      return (o.items || []).some((it) => it.sellerId === user.id || myListingIds.has(it.id));
    });
  }, [isDashboard, isAuthenticated, user, path, orders, allListings]);

  const notifications = useMemo(() => {
    if (!isDashboard) return [];
    const list = [];
    for (const ord of relevantOrders) {
      if (ord.status === 'disputed') {
        list.push({
          id: `disp-${ord.id}`,
          tone: 'danger',
          icon: AlertTriangle,
          title: `Đơn #${ord.orderCode} đang khiếu nại`,
          sub: 'KnosPay đang tạm đóng băng tiền',
          to: `/orders/${encodeURIComponent(ord.id)}`
        });
      } else if (ord.status === 'delivered') {
        list.push({
          id: `del-${ord.id}`,
          tone: 'positive',
          icon: PackageCheck,
          title: `Đơn #${ord.orderCode} đã bàn giao`,
          sub: path === '/orders' ? 'Xác nhận đã nhận để giải ngân' : 'Đang chờ người mua xác nhận',
          to: `/orders/${encodeURIComponent(ord.id)}`
        });
      } else if (ord.status === 'awaiting_payment') {
        list.push({
          id: `pay-${ord.id}`,
          tone: 'warning',
          icon: Wallet,
          title: `Đơn #${ord.orderCode} chờ thanh toán`,
          sub: `${Number(ord.totalAmount || 0).toLocaleString('vi-VN')}₫`,
          to: `/orders/${encodeURIComponent(ord.id)}`
        });
      } else if (ord.status === 'escrow_holding') {
        list.push({
          id: `esc-${ord.id}`,
          tone: 'warning',
          icon: ShieldCheck,
          title: `KnosPay đang giữ hộ #${ord.orderCode}`,
          sub: `${Number(ord.subtotal || ord.totalAmount || 0).toLocaleString('vi-VN')}₫`,
          to: `/orders/${encodeURIComponent(ord.id)}`
        });
      }
    }
    return list.slice(0, 4);
  }, [isDashboard, relevantOrders, path]);

  const activities = useMemo(() => {
    if (!isDashboard) return [];
    const events = [];
    for (const ord of relevantOrders) {
      const history = Array.isArray(ord.statusHistory) ? ord.statusHistory : [];
      if (history.length > 0) {
        const last = history[history.length - 1];
        events.push({
          id: `${ord.id}-${last.status}`,
          title: `${STATUS_SHORT[last.status] || last.status} · #${ord.orderCode}`,
          time: last.at || ord.createdAt,
          amount: Number(ord.totalAmount || ord.subtotal || 0),
          to: `/orders/${encodeURIComponent(ord.id)}`
        });
      } else {
        events.push({
          id: `${ord.id}-created`,
          title: `${STATUS_SHORT[ord.status] || ord.status} · #${ord.orderCode}`,
          time: ord.createdAt,
          amount: Number(ord.totalAmount || ord.subtotal || 0),
          to: `/orders/${encodeURIComponent(ord.id)}`
        });
      }
    }
    return events
      .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
      .slice(0, 5);
  }, [isDashboard, relevantOrders]);

  const recentChats = useMemo(() => {
    if (!isDashboard || !isAuthenticated) return [];
    const byListing = new Map();
    const sorted = [...messages].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    for (const m of sorted) {
      const key = m.listingId || 'general';
      if (!byListing.has(key)) {
        byListing.set(key, m);
      }
    }
    return Array.from(byListing.values()).slice(0, 4);
  }, [isDashboard, isAuthenticated, messages]);

  if (!isHome && !isDashboard) return null;

  return (
    <aside
      aria-label="Thông tin bổ sung"
      className="hidden xl:flex w-[296px] shrink-0 flex-col"
    >
      <div className="sticky top-[72px] flex max-h-[calc(100svh-88px)] flex-col gap-4 overflow-y-auto no-scrollbar pb-4">
        {isHome ? (
          <>
            {/* Top Schools */}
            <section className="rounded-2xl bg-surface/95 p-4 shadow-[var(--shadow-sm)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <GraduationCap className="h-4 w-4 text-positive" strokeWidth={1.8} />
                  <span>Trường học sôi nổi</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/schools')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted hover:text-ink transition-colors"
                >
                  <span>Tất cả</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>

              <div className="space-y-1">
                {topSchools.map((sc) => {
                  const active = filters.school === sc.name;
                  return (
                    <button
                      key={sc.name}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          school: prev.school === sc.name ? 'all' : sc.name
                        }))
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${active
                        ? 'bg-ink text-canvas font-medium'
                        : 'text-secondary hover:bg-surfaceAlt/70 hover:text-ink'
                      }`}
                    >
                      <span className="truncate">{sc.name}</span>
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${active
                          ? 'bg-canvas/20 text-canvas'
                          : 'bg-surfaceAlt text-muted'
                        }`}
                      >
                        {sc.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Latest Listings */}
            <section className="rounded-2xl bg-surface/95 p-4 shadow-[var(--shadow-sm)] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Sparkles className="h-4 w-4 text-warning" strokeWidth={1.8} />
                <span>Tin mới đăng gần đây</span>
              </div>
              <div className="space-y-2.5">
                {latestListings.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/listing/${encodeURIComponent(item.id)}`)}
                    className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-surfaceAlt/60 transition-colors"
                  >
                    <img
                      src={normalizeAssetUrl(item.image)}
                      alt={item.title}
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded-lg bg-surfaceAlt object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-ink">{item.title}</div>
                      <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate text-muted">{item.school}</span>
                        <span className="shrink-0 font-mono font-semibold tabular-nums text-danger">
                          {Number(item.price || 0).toLocaleString('vi-VN')}₫
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* KnosPay Safety Note */}
            <section className="rounded-2xl bg-surface/95 p-4 shadow-[var(--shadow-sm)] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <ShieldCheck className="h-4 w-4 text-positive" strokeWidth={1.8} />
                <span>Giao dịch an toàn KnosPay</span>
              </div>
              <p className="text-[11px] leading-relaxed text-secondary">
                Tiền của bạn được giữ hộ cho tới khi nhận và kiểm tra sản phẩm trực tiếp tại trường.
              </p>
              <button
                type="button"
                onClick={() => navigate('/knospay')}
                className="inline-flex items-center gap-1 text-xs font-medium text-positive hover:underline"
              >
                <span>Tìm hiểu cơ chế bảo vệ</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </section>
          </>
        ) : (
          <>
            {/* Notifications / Pending Actions */}
            <section className="rounded-2xl bg-surface/95 p-4 shadow-[var(--shadow-sm)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Bell className="h-4 w-4 text-warning" strokeWidth={1.8} />
                  <span>Thông báo &amp; Cần xử lý</span>
                </div>
                {notifications.length > 0 && (
                  <span className="rounded-md bg-surfaceAlt px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-ink">
                    {notifications.length}
                  </span>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="text-xs text-muted py-2">Không có đơn hàng nào cần xử lý gấp.</p>
              ) : (
                <div className="space-y-2">
                  {notifications.map((n) => {
                    const Icon = n.icon;
                    const toneCls =
                      n.tone === 'danger'
                        ? 'bg-dangerSoft text-danger'
                        : n.tone === 'positive'
                          ? 'bg-positiveSoft text-positive'
                          : 'bg-warningSoft text-warning';
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => navigate(n.to)}
                        className="flex w-full items-start gap-2.5 rounded-xl p-2 text-left hover:bg-surfaceAlt/60 transition-colors"
                      >
                        <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${toneCls}`}>
                          <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium text-ink">{n.title}</div>
                          <div className="truncate text-[11px] text-muted">{n.sub}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Recent Activity Timeline */}
            <section className="rounded-2xl bg-surface/95 p-4 shadow-[var(--shadow-sm)] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Clock className="h-4 w-4 text-positive" strokeWidth={1.8} />
                <span>Hoạt động gần đây</span>
              </div>
              {activities.length === 0 ? (
                <p className="text-xs text-muted py-1">Chưa có lịch sử giao dịch.</p>
              ) : (
                <div className="space-y-2.5">
                  {activities.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => navigate(act.to)}
                      className="flex w-full items-start gap-2.5 rounded-lg p-1.5 text-left hover:bg-surfaceAlt/50 transition-colors"
                    >
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-positive" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium text-ink">{act.title}</div>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-muted">
                          <span className="font-mono tabular-nums">{formatShortTime(act.time)}</span>
                          <span className="font-mono tabular-nums text-secondary">
                            {act.amount.toLocaleString('vi-VN')}₫
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Messages */}
            <section className="rounded-2xl bg-surface/95 p-4 shadow-[var(--shadow-sm)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <MessageSquare className="h-4 w-4 text-secondary" strokeWidth={1.8} />
                  <span>Tin nhắn gần đây</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/messages')}
                  className="text-[11px] font-medium text-muted hover:text-ink transition-colors"
                >
                  Mở hộp thư
                </button>
              </div>
              {recentChats.length === 0 ? (
                <p className="text-xs text-muted py-1">Chưa có tin nhắn nào.</p>
              ) : (
                <div className="space-y-2">
                  {recentChats.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => navigate('/messages')}
                      className="flex w-full items-start gap-2.5 rounded-xl p-1.5 text-left hover:bg-surfaceAlt/60 transition-colors"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surfaceAlt text-[11px] font-semibold text-ink">
                        {(msg.senderName || 'U').trim().slice(-1).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium text-ink">
                          {msg.senderName || 'Người dùng UniCo'}
                        </div>
                        <div className="truncate text-[11px] text-muted">{msg.text}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
