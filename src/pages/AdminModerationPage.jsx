import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileSearch,
  LayoutDashboard,
  Lock,
  PackageCheck,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  XCircle
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { adminSetUserVerification, fetchAdminUsers, normalizeAssetUrl } from '../services/api';
import AnalyticsBento from '../components/AnalyticsBento';

const ORDER_STATUS_LABELS = {
  awaiting_payment: 'Chờ thanh toán',
  confirmed_pickup: 'Hẹn nhận tại trường',
  escrow_holding: 'KnosPay giữ hộ',
  paid: 'Đã thanh toán',
  delivered: 'Đã bàn giao',
  completed: 'Hoàn tất',
  disputed: 'Khiếu nại',
  cancelled: 'Đã hủy'
};

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

export default function AdminModerationPage({ onNotify }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    isAdminAccount,
    setAdminMode,
    orders,
    allListings,
    knosPayFeeRate,
    handleUpdateOrderStatus,
    handleDeleteListing
  } = useStore();

  const validTabs = ['overview', 'users', 'orders', 'disputes', 'ekyc', 'listings'];
  const urlTab = searchParams.get('tab') || 'overview';
  const activeTab = validTabs.includes(urlTab) ? urlTab : 'overview';

  const setActiveTab = (nextTab) => {
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const [dbUsers, setDbUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [busyKey, setBusyKey] = useState('');

  // Filters
  const [userQuery, setUserQuery] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [orderFilter, setOrderFilter] = useState('all');
  const [listingQuery, setListingQuery] = useState('');

  // Keep Admin sidebar active whenever an Admin opens /admin
  useEffect(() => {
    if (isAdminAccount) {
      setAdminMode('admin');
    }
  }, [isAdminAccount, setAdminMode]);

  // Load real user roster from backend API
  useEffect(() => {
    if (!isAdminAccount) return;
    let active = true;
    setLoadingUsers(true);
    fetchAdminUsers()
      .then((list) => {
        if (active) setDbUsers(list);
      })
      .catch((err) => {
        if (active) onNotify?.(err.message || 'Không thể tải danh sách người dùng');
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [isAdminAccount, onNotify]);

  // Managed users list with live listing/order stats
  const managedUsers = useMemo(() => {
    const map = new Map();
    for (const u of dbUsers) {
      if (u?.id) map.set(u.id, u);
    }
    if (user?.id) map.set(user.id, { ...map.get(user.id), ...user });

    const listingCountBySeller = new Map();
    for (const l of allListings) {
      if (l.sellerId) listingCountBySeller.set(l.sellerId, (listingCountBySeller.get(l.sellerId) || 0) + 1);
    }
    const orderCountByUser = new Map();
    for (const o of orders) {
      if (o.buyerId) orderCountByUser.set(o.buyerId, (orderCountByUser.get(o.buyerId) || 0) + 1);
    }

    return Array.from(map.values()).map((u) => ({
      ...u,
      verified: Boolean(u.verified),
      listingCount: listingCountBySeller.get(u.id) || 0,
      orderCount: orderCountByUser.get(u.id) || 0
    }));
  }, [dbUsers, user, allListings, orders]);

  const pendingEkycUsers = useMemo(
    () =>
      managedUsers.filter(
        (u) => !u.verified && (u.verifiedMethod === 'pending_review' || u.verificationStatus === 'pending')
      ),
    [managedUsers]
  );

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (userFilter === 'verified' && !u.verified) return false;
      if (userFilter === 'unverified' && u.verified) return false;
      if (!q) return true;
      return (
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.school || '').toLowerCase().includes(q) ||
        String(u.contact || '').toLowerCase().includes(q)
      );
    });
  }, [managedUsers, userQuery, userFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter === 'awaiting' && o.status !== 'awaiting_payment') return false;
      if (orderFilter === 'active' && !['escrow_holding', 'delivered', 'confirmed_pickup'].includes(o.status)) return false;
      if (orderFilter === 'completed' && !['completed', 'paid'].includes(o.status)) return false;
      if (orderFilter === 'issues' && !['disputed', 'cancelled'].includes(o.status)) return false;
      if (!q) return true;
      const firstTitle = (o.items || [])[0]?.title || '';
      return (
        String(o.orderCode || '').toLowerCase().includes(q) ||
        String(o.buyerName || '').toLowerCase().includes(q) ||
        firstTitle.toLowerCase().includes(q)
      );
    });
  }, [orders, orderQuery, orderFilter]);

  const disputedOrders = useMemo(() => orders.filter((o) => o.status === 'disputed'), [orders]);
  const resolvedDisputes = useMemo(() => orders.filter((o) => o.status !== 'disputed' && Boolean(o.resolutionNote)), [orders]);

  const platformKnosPayRevenue = useMemo(
    () => orders.filter((o) => o.paymentMode === 'knospay_escrow' && o.status === 'completed').reduce((s, o) => s + Number(o.knosPayFee || 0), 0),
    [orders]
  );

  const filteredListings = useMemo(() => {
    const q = listingQuery.trim().toLowerCase();
    if (!q) return allListings.slice(0, 30);
    return allListings
      .filter(
        (item) =>
          String(item.title || '').toLowerCase().includes(q) ||
          String(item.school || '').toLowerCase().includes(q) ||
          String(item.sellerName || '').toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [allListings, listingQuery]);

  const pendingEkycCount = pendingEkycUsers.length;
  const verifiedUsersCount = managedUsers.filter((u) => u.verified).length;

  // Strict Guard for non-admin accounts
  if (!isAdminAccount) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <div className="rounded-2xl bg-surface p-7 sm:p-8 text-center shadow-[var(--shadow-sm)] space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-dangerSoft text-danger">
            <Lock className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <h1 className="text-lg font-medium text-ink">
            Khu vực dành riêng cho Quản trị viên UniCo
          </h1>
          <p className="text-xs sm:text-sm text-secondary leading-relaxed">
            Tài khoản hiện tại không có quyền truy cập Bảng điều phối vận hành &amp; Kiểm duyệt UniCo. Vui lòng liên hệ quản trị hệ thống nếu bạn cần được cấp quyền.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-xs font-medium text-canvas hover:opacity-90 transition-opacity"
            >
              Quay về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }

  async function handleToggleVerified(u, nextVerified) {
    const key = `ver-${u.id}`;
    if (busyKey) return;
    setBusyKey(key);
    try {
      const updated = await adminSetUserVerification(u.id, {
        verified: nextVerified,
        verifiedMethod: nextVerified ? 'student_card' : 'none'
      });
      setDbUsers((prev) => prev.map((item) => (item.id === u.id ? { ...item, ...updated } : item)));
      onNotify?.(nextVerified ? `Đã cấp tích xanh HSSV cho ${u.name}` : `Đã thu hồi xác thực của ${u.name}`);
    } catch (err) {
      onNotify?.(err.message || 'Không thể cập nhật trạng thái xác thực');
    } finally {
      setBusyKey('');
    }
  }

  async function resolveOrderAsAdmin(ord, decision) {
    const key = `adm-${ord.id}`;
    if (busyKey) return;
    setBusyKey(key);
    const note = (resolutionNotes[ord.id] || '').trim();
    try {
      if (decision === 'refund') {
        await handleUpdateOrderStatus(ord.id, 'cancelled', {
          actorRole: 'arbiter',
          resolutionNote: note || 'Admin UniCo đã hoàn tiền 100% cho người mua và hủy đơn.'
        });
        onNotify?.(`Đã hoàn tiền và hủy đơn #${ord.orderCode}`);
      } else {
        await handleUpdateOrderStatus(ord.id, 'completed', {
          actorRole: 'arbiter',
          resolutionNote: note || 'Admin UniCo đã xác nhận hoàn tất và giải ngân đơn hàng.'
        });
        onNotify?.(`Đã giải ngân hoàn tất đơn #${ord.orderCode}`);
      }
      setResolutionNotes((prev) => ({ ...prev, [ord.id]: '' }));
    } catch (err) {
      onNotify?.(err.message || 'Không thể cập nhật trạng thái đơn hàng');
    } finally {
      setBusyKey('');
    }
  }

  async function handleEkycDecision(targetUser, decision) {
    await handleToggleVerified(targetUser, decision === 'approved');
  }

  async function handleRemoveListing(item) {
    const key = `del-${item.id}`;
    if (busyKey) return;
    setBusyKey(key);
    try {
      await handleDeleteListing(item.id);
      onNotify?.(`Đã gỡ tin đăng ${item.title}`);
    } catch (err) {
      onNotify?.(err.message || 'Không thể gỡ tin đăng');
    } finally {
      setBusyKey('');
    }
  }

  const tabs = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'users', label: 'Người dùng', icon: Users, count: managedUsers.length },
    { id: 'orders', label: 'Đơn toàn sàn', icon: ClipboardList, count: orders.length },
    { id: 'disputes', label: 'Trọng tài', icon: Scale, count: disputedOrders.length },
    { id: 'ekyc', label: 'Duyệt eKYC', icon: UserCheck, count: pendingEkycCount },
    { id: 'listings', label: 'Kiểm duyệt tin', icon: FileSearch, count: allListings.length }
  ];

  return (
    <div className="w-full py-1 sm:py-2 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-semibold text-ink">
              Bảng điều phối &amp; Quản trị UniCo
            </h1>
            <span className="rounded-md bg-positiveSoft px-2 py-0.5 text-[11px] font-semibold text-positive">
              Admin Mode
            </span>
          </div>
          <p className="text-xs text-muted mt-0.5">
            Quản trị viên: <span className="font-medium text-ink">{user?.name}</span> · Giám sát dòng tiền KnosPay, người dùng, đơn hàng toàn sàn và kiểm duyệt.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAdminMode('user');
            onNotify?.('Đã chuyển sang chế độ Người mua / bán');
            navigate('/');
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-surface px-3.5 text-xs font-medium text-ink shadow-[var(--shadow-sm)] hover:bg-surfaceAlt transition-colors"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>Chuyển sang Người mua / bán</span>
        </button>
      </div>

      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors ${active
                ? 'bg-ink text-canvas shadow-[var(--shadow-sm)]'
                : 'bg-surface text-secondary hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${active ? 'bg-canvas/20 text-canvas' : 'bg-surfaceAlt text-muted'}`}>
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-4">
          <AnalyticsBento
            mode="platform"
            orders={orders}
            listings={allListings}
            listingsCount={allListings.length}
            knosPayFeeRate={knosPayFeeRate}
            platformKnosPayRevenue={platformKnosPayRevenue}
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className="rounded-xl bg-surface p-4 text-left shadow-[var(--shadow-sm)] hover:bg-surfaceAlt/50 transition-colors"
            >
              <div className="text-xs text-muted">Tổng người dùng HSSV</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink">{managedUsers.length}</div>
              <div className="mt-0.5 text-[11px] text-positive">{verifiedUsersCount} đã xác thực tích xanh</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('disputes')}
              className="rounded-xl bg-surface p-4 text-left shadow-[var(--shadow-sm)] hover:bg-surfaceAlt/50 transition-colors"
            >
              <div className="text-xs text-muted">Tranh chấp KnosPay</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-danger">{disputedOrders.length}</div>
              <div className="mt-0.5 text-[11px] text-muted">{resolvedDisputes.length} vụ đã phân xử</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ekyc')}
              className="rounded-xl bg-surface p-4 text-left shadow-[var(--shadow-sm)] hover:bg-surfaceAlt/50 transition-colors"
            >
              <div className="text-xs text-muted">Hồ sơ eKYC chờ duyệt</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-warning">{pendingEkycCount}</div>
              <div className="mt-0.5 text-[11px] text-muted">Thẻ HSSV gửi thủ công</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className="rounded-xl bg-surface p-4 text-left shadow-[var(--shadow-sm)] hover:bg-surfaceAlt/50 transition-colors"
            >
              <div className="text-xs text-muted">Tin đăng toàn sàn</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink">{allListings.length}</div>
              <div className="mt-0.5 text-[11px] text-muted">Đang hiển thị trên UniCo</div>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <section className="rounded-2xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="text"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Tìm theo tên, trường học hoặc email..."
                className="h-9 w-full rounded-xl bg-surfaceAlt pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'verified', label: 'Đã xác thực' },
                { id: 'unverified', label: 'Chưa xác thực' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className={`h-8 rounded-lg px-2.5 text-xs font-medium transition-colors ${userFilter === f.id ? 'bg-ink text-canvas' : 'bg-surfaceAlt text-secondary hover:text-ink'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loadingUsers ? (
            <div className="rounded-xl bg-surfaceAlt/50 p-6 text-center text-xs text-muted">
              Đang tải danh sách tài khoản từ hệ thống...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="rounded-xl bg-surfaceAlt/50 p-6 text-center text-xs text-muted">
              Không có tài khoản nào khớp bộ lọc.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surfaceAlt/50 p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ${u.verified ? 'bg-positiveSoft text-positive' : 'bg-surface text-secondary'}`}>
                      {(u.name || 'U').trim().slice(-1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-ink truncate">{u.name}</span>
                        {u.isAdmin && (
                          <span className="rounded-md bg-dangerSoft px-1.5 py-0.5 text-[10px] font-semibold text-danger">Admin</span>
                        )}
                        {u.verified && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-positiveSoft px-1.5 py-0.5 text-[10px] font-medium text-positive">
                            <BadgeCheck className="h-3 w-3" /> HSSV
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted truncate">
                        {u.school} · {u.contact} · {u.listingCount} tin · {u.orderCount} đơn mua
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyKey === `ver-${u.id}`}
                      onClick={() => handleToggleVerified(u, !u.verified)}
                      className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium transition-colors disabled:opacity-50 ${u.verified
                        ? 'bg-surface text-secondary hover:text-ink'
                        : 'bg-positiveSoft text-positive hover:opacity-90'
                      }`}
                    >
                      <BadgeCheck className="h-3.5 w-3.5" />
                      <span>{u.verified ? 'Thu hồi xanh' : 'Cấp tích xanh'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'orders' && (
        <section className="rounded-2xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="text"
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="Tìm mã đơn (#UC...), người mua hoặc sản phẩm..."
                className="h-9 w-full rounded-xl bg-surfaceAlt pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'awaiting', label: 'Chờ thanh toán' },
                { id: 'active', label: 'Đang giữ / giao' },
                { id: 'completed', label: 'Hoàn tất' },
                { id: 'issues', label: 'Khiếu nại / hủy' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderFilter(f.id)}
                  className={`h-8 shrink-0 rounded-lg px-2.5 text-xs font-medium transition-colors ${orderFilter === f.id ? 'bg-ink text-canvas' : 'bg-surfaceAlt text-secondary hover:text-ink'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredOrders.length === 0 && (
              <div className="rounded-xl bg-surfaceAlt/50 px-4 py-8 text-center text-xs text-muted">
                Không có đơn hàng nào khớp bộ lọc hiện tại.
              </div>
            )}
            {filteredOrders.map((ord) => {
              const firstItem = (ord.items || [])[0];
              const canIntervene = !['completed', 'cancelled'].includes(ord.status);
              return (
                <div key={ord.id} className="rounded-xl bg-surfaceAlt/50 p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {firstItem?.image && (
                      <img
                        src={normalizeAssetUrl(firstItem.image)}
                        alt={firstItem.title}
                        className="h-11 w-11 shrink-0 rounded-lg bg-surface object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-ink">#{ord.orderCode}</span>
                        <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-medium text-secondary">
                          {ORDER_STATUS_LABELS[ord.status] || ord.status}
                        </span>
                        <span className="font-mono text-[11px] text-muted">{formatTime(ord.createdAt)}</span>
                      </div>
                      <div className="truncate text-xs text-ink mt-0.5">{firstItem?.title || 'Đơn hàng UniCo'}</div>
                      <div className="text-[11px] text-muted">
                        Người mua: {ord.buyerName || 'HSSV'} · Tổng:{' '}
                        <span className="font-mono font-semibold text-ink">
                          {Number(ord.totalAmount || 0).toLocaleString('vi-VN')}₫
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      to={`/orders/${encodeURIComponent(ord.id)}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-surface px-2.5 text-[11px] font-medium text-ink hover:bg-accentSoft"
                    >
                      <span>Chi tiết</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    {canIntervene && (
                      <>
                        {ord.status !== 'awaiting_payment' && (
                          <button
                            type="button"
                            disabled={busyKey === `adm-${ord.id}`}
                            onClick={() => resolveOrderAsAdmin(ord, 'release')}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-positiveSoft px-2.5 text-[11px] font-medium text-positive hover:opacity-90 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Giải ngân</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyKey === `adm-${ord.id}`}
                          onClick={() => resolveOrderAsAdmin(ord, 'refund')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-dangerSoft px-2.5 text-[11px] font-medium text-danger hover:opacity-90 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{ord.status === 'awaiting_payment' ? 'Hủy đơn' : 'Hoàn tiền'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'disputes' && (
        <section className="rounded-2xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)] space-y-4">
          <h2 className="text-sm font-semibold text-ink">Hàng đợi Trọng tài KnosPay ({disputedOrders.length})</h2>
          {disputedOrders.length === 0 ? (
            <div className="rounded-xl bg-surfaceAlt/50 p-6 text-center text-xs text-muted">
              Hiện không có đơn tranh chấp nào đang chờ phân xử.
            </div>
          ) : (
            <div className="space-y-3">
              {disputedOrders.map((ord) => (
                <div key={ord.id} className="rounded-xl bg-warningSoft/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono text-xs font-semibold text-ink">
                      #{ord.orderCode} · {Number(ord.totalAmount || 0).toLocaleString('vi-VN')}₫
                    </div>
                    <Link to={`/orders/${encodeURIComponent(ord.id)}`} className="text-xs font-medium text-ink underline">
                      Xem hồ sơ đơn
                    </Link>
                  </div>
                  <p className="text-xs text-secondary">
                    Lý do khiếu nại: <span className="font-medium text-ink">{ord.disputeReason || 'Người mua yêu cầu đối chiếu lại sản phẩm.'}</span>
                  </p>
                  <input
                    type="text"
                    value={resolutionNotes[ord.id] || ''}
                    onChange={(e) => setResolutionNotes((prev) => ({ ...prev, [ord.id]: e.target.value }))}
                    placeholder="Ghi chú kết luận trọng tài KnosPay..."
                    className="h-9 w-full rounded-lg bg-surface px-3 text-xs text-ink placeholder:text-muted focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `adm-${ord.id}`}
                      onClick={() => resolveOrderAsAdmin(ord, 'refund')}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-dangerSoft px-3 text-xs font-medium text-danger"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Hoàn tiền 100% người mua</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `adm-${ord.id}`}
                      onClick={() => resolveOrderAsAdmin(ord, 'release')}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-positiveSoft px-3 text-xs font-medium text-positive"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      <span>Giải ngân cho người bán</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'ekyc' && (
        <section className="rounded-2xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)] space-y-3">
          <h2 className="text-sm font-semibold text-ink">Duyệt hồ sơ thẻ HSSV ({pendingEkycCount} chờ duyệt)</h2>
          {pendingEkycUsers.length === 0 ? (
            <div className="rounded-xl bg-surfaceAlt/50 p-6 text-center text-xs text-muted">
              Hiện không có hồ sơ thẻ HSSV nào đang chờ duyệt thủ công.
            </div>
          ) : (
            pendingEkycUsers.map((entry) => (
              <div key={entry.id} className="rounded-xl bg-surfaceAlt/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {entry.cardImageUrl && (
                    <a href={normalizeAssetUrl(entry.cardImageUrl)} target="_blank" rel="noopener noreferrer" className="shrink-0">
                      <img
                        src={normalizeAssetUrl(entry.cardImageUrl)}
                        alt={`Thẻ HSSV ${entry.name}`}
                        className="h-12 w-16 rounded-lg object-cover bg-surface"
                      />
                    </a>
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ink">{entry.name}</span>
                      <span className="text-[11px] text-muted">{entry.school}</span>
                      <span className="rounded-md bg-warningSoft px-1.5 py-0.5 text-[10px] font-medium text-warning">
                        Chờ duyệt
                      </span>
                    </div>
                    <p className="text-xs text-secondary truncate">
                      {entry.contact} · {entry.role}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyKey === `ver-${entry.id}`}
                    onClick={() => handleEkycDecision(entry, 'approved')}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-positiveSoft px-3 text-xs font-medium text-positive disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Duyệt</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `ver-${entry.id}`}
                    onClick={() => handleEkycDecision(entry, 'rejected')}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-dangerSoft px-3 text-xs font-medium text-danger disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Từ chối</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {activeTab === 'listings' && (
        <section className="rounded-2xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-sm)] space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="text"
              value={listingQuery}
              onChange={(e) => setListingQuery(e.target.value)}
              placeholder="Tìm sản phẩm theo tiêu đề, trường hoặc người bán..."
              className="h-9 w-full rounded-xl bg-surfaceAlt pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:outline-none"
            />
          </div>
          <div className="space-y-2">
            {filteredListings.length === 0 && (
              <div className="rounded-xl bg-surfaceAlt/50 px-4 py-8 text-center text-xs text-muted">
                Không tìm thấy tin đăng nào khớp từ khóa tìm kiếm.
              </div>
            )}
            {filteredListings.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surfaceAlt/50 p-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={normalizeAssetUrl(item.image)}
                    alt={item.title}
                    className="h-11 w-11 shrink-0 rounded-lg bg-surface object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-ink">{item.title}</div>
                    <div className="text-[11px] text-muted truncate">
                      {item.sellerName} · {item.school} ·{' '}
                      <span className="font-mono font-medium text-ink">{Number(item.price || 0).toLocaleString('vi-VN')}₫</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/listing/${encodeURIComponent(item.id)}`}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-surface px-2.5 text-[11px] font-medium text-ink"
                  >
                    <span>Xem</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    disabled={busyKey === `del-${item.id}`}
                    onClick={() => handleRemoveListing(item)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-dangerSoft px-2.5 text-[11px] font-medium text-danger disabled:opacity-50"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>Gỡ tin</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
