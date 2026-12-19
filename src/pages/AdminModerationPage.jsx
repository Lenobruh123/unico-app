import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  BadgeCheck,
  Ban,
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
  ShieldCheck,
  Unlock,
  UserCheck,
  Users,
  XCircle
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { normalizeAssetUrl } from '../services/api';
import { ADMIN_DEMO_USER } from '../data/constants';
import AnalyticsBento from '../components/AnalyticsBento';

const QUEUE_STORAGE_KEY = 'unico_admin_ekyc_queue_v1';
const USER_OVERRIDES_KEY = 'unico_admin_user_overrides_v1';

const DEFAULT_EKYC_QUEUE = [
  {
    id: 'ekyc-01',
    name: 'Phạm Gia Bảo',
    role: 'Học sinh THPT',
    school: 'THPT Tùng Thiện',
    contact: 'giabao.12a3@gmail.com',
    method: 'student_card',
    submittedAt: '2026-12-14T08:15:00.000Z',
    note: 'Đã tải ảnh thẻ học sinh lớp 12A3 rõ họ tên & dấu trường (chưa bật webcam).',
    status: 'pending',
    reviewNote: ''
  },
  {
    id: 'ekyc-02',
    name: 'Đỗ Ngọc Ánh',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Kinh tế Quốc dân',
    contact: 'anhdn.k65@gmail.com',
    method: 'student_card',
    submittedAt: '2026-12-14T10:40:00.000Z',
    note: 'Tải ảnh thẻ sinh viên khóa 65, mã SV rõ nét, đề nghị duyệt thủ công.',
    status: 'pending',
    reviewNote: ''
  }
];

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

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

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
    switchDemoUser,
    orders,
    allListings,
    knosPayFeeRate,
    handleUpdateOrderStatus,
    handleDeleteListing,
    handleApproveCurrentUserVerification
  } = useStore();

  const validTabs = ['overview', 'users', 'orders', 'disputes', 'ekyc', 'listings'];
  const urlTab = searchParams.get('tab') || 'overview';
  const activeTab = validTabs.includes(urlTab) ? urlTab : 'overview';

  const setActiveTab = (nextTab) => {
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const [ekycQueue, setEkycQueue] = useState(() => loadJson(QUEUE_STORAGE_KEY, DEFAULT_EKYC_QUEUE));
  const [userOverrides, setUserOverrides] = useState(() => loadJson(USER_OVERRIDES_KEY, {}));
  const [seedUsers, setSeedUsers] = useState([]);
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

  // Lazily load full user roster from seedData
  useEffect(() => {
    let active = true;
    import('../data/seedData').then((mod) => {
      if (active && Array.isArray(mod?.SEED_DATA?.users)) {
        setSeedUsers(mod.SEED_DATA.users);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(ekycQueue));
    } catch {
      // ignore
    }
  }, [ekycQueue]);

  useEffect(() => {
    try {
      localStorage.setItem(USER_OVERRIDES_KEY, JSON.stringify(userOverrides));
    } catch {
      // ignore
    }
  }, [userOverrides]);

  // Managed users list with live listing/order stats
  const managedUsers = useMemo(() => {
    const map = new Map();
    for (const u of seedUsers) { if (u?.id) map.set(u.id, u); }
    map.set(ADMIN_DEMO_USER.id, ADMIN_DEMO_USER);
    if (user?.id) map.set(user.id, { ...map.get(user.id), ...user });

    const listingCountBySeller = new Map();
    for (const l of allListings) {
      if (l.sellerId) listingCountBySeller.set(l.sellerId, (listingCountBySeller.get(l.sellerId) || 0) + 1);
    }
    const orderCountByUser = new Map();
    for (const o of orders) {
      if (o.buyerId) orderCountByUser.set(o.buyerId, (orderCountByUser.get(o.buyerId) || 0) + 1);
    }

    return Array.from(map.values()).map((u) => {
      const ov = userOverrides[u.id] || {};
      return {
        ...u,
        verified: typeof ov.verified === 'boolean' ? ov.verified : Boolean(u.verified),
        locked: Boolean(ov.locked),
        listingCount: listingCountBySeller.get(u.id) || 0,
        orderCount: orderCountByUser.get(u.id) || 0
      };
    });
  }, [seedUsers, user, userOverrides, allListings, orders]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (userFilter === 'verified' && !u.verified) return false;
      if (userFilter === 'unverified' && u.verified) return false;
      if (userFilter === 'locked' && !u.locked) return false;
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

  const pendingEkycCount = ekycQueue.filter((e) => e.status === 'pending').length;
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
            Tài khoản hiện tại không có quyền truy cập Bảng điều phối vận hành &amp; Kiểm duyệt. Hãy chuyển sang tài khoản <strong>Demo Admin</strong> để sử dụng đầy đủ tính năng quản trị.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                switchDemoUser(ADMIN_DEMO_USER);
                setAdminMode('admin');
                onNotify?.(`Đã chuyển sang tài khoản Admin ${ADMIN_DEMO_USER.name}`);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-medium text-canvas hover:opacity-90 transition-opacity"
            >
              <ShieldCheck className="h-4 w-4" strokeWidth={1.8} />
              <span>Đăng nhập nhanh Demo Admin</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex h-10 items-center rounded-xl bg-surfaceAlt px-4 text-xs font-medium text-ink hover:bg-accentSoft transition-colors"
            >
              Quay về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }

  function toggleUserField(u, field) {
    if (u.isAdmin && field === 'locked') {
      onNotify?.('Không thể khóa tài khoản Quản trị viên đang hoạt động.');
      return;
    }
    const nextVal = !u[field];
    setUserOverrides((prev) => ({
      ...prev,
      [u.id]: { ...(prev[u.id] || {}), [field]: nextVal }
    }));
    if (field === 'verified') {
      onNotify?.(nextVal ? `Đã cấp tích xanh HSSV cho ${u.name}` : `Đã thu hồi xác thực của ${u.name}`);
    } else {
      onNotify?.(nextVal ? `Đã tạm khóa tài khoản ${u.name}` : `Đã mở khóa tài khoản ${u.name}`);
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

  function handleEkycDecision(entryId, decision) {
    setEkycQueue((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? {
              ...item,
              status: decision,
              reviewNote: decision === 'approved' ? 'Admin đã đối chiếu hợp lệ và cấp tích xanh.' : 'Ảnh thẻ mờ, yêu cầu gửi lại.'
            }
          : item
      )
    );
    onNotify?.(decision === 'approved' ? 'Đã duyệt hồ sơ eKYC' : 'Đã từ chối hồ sơ eKYC');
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

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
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
            mode="seller"
            orders={orders}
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
                { id: 'unverified', label: 'Chưa xác thực' },
                { id: 'locked', label: 'Đang khóa' }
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

          <div className="space-y-2">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surfaceAlt/50 p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ${u.locked ? 'bg-dangerSoft text-danger' : u.verified ? 'bg-positiveSoft text-positive' : 'bg-surface text-secondary'}`}>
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
                      {u.locked && (
                        <span className="rounded-md bg-dangerSoft px-1.5 py-0.5 text-[10px] font-medium text-danger">Đã khóa</span>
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
                    onClick={() => toggleUserField(u, 'verified')}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${u.verified
                      ? 'bg-surface text-secondary hover:text-ink'
                      : 'bg-positiveSoft text-positive hover:opacity-90'
                    }`}
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    <span>{u.verified ? 'Thu hồi xanh' : 'Cấp tích xanh'}</span>
                  </button>
                  {!u.isAdmin && (
                    <button
                      type="button"
                      onClick={() => toggleUserField(u, 'locked')}
                      className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${u.locked
                        ? 'bg-positiveSoft text-positive'
                        : 'bg-dangerSoft text-danger'
                      }`}
                    >
                      {u.locked ? <Unlock className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                      <span>{u.locked ? 'Mở khóa' : 'Khóa'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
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
                        <button
                          type="button"
                          disabled={busyKey === `adm-${ord.id}`}
                          onClick={() => resolveOrderAsAdmin(ord, 'release')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-positiveSoft px-2.5 text-[11px] font-medium text-positive hover:opacity-90 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Giải ngân</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `adm-${ord.id}`}
                          onClick={() => resolveOrderAsAdmin(ord, 'refund')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-dangerSoft px-2.5 text-[11px] font-medium text-danger hover:opacity-90 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Hoàn tiền</span>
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
          {ekycQueue.map((entry) => (
            <div key={entry.id} className="rounded-xl bg-surfaceAlt/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-ink">{entry.name}</span>
                  <span className="text-[11px] text-muted">{entry.school}</span>
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${entry.status === 'approved' ? 'bg-positiveSoft text-positive' : entry.status === 'rejected' ? 'bg-dangerSoft text-danger' : 'bg-warningSoft text-warning'}`}>
                    {entry.status === 'approved' ? 'Đã duyệt' : entry.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt'}
                  </span>
                </div>
                <p className="text-xs text-secondary">{entry.note}</p>
              </div>
              {entry.status === 'pending' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleEkycDecision(entry.id, 'approved')}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-positiveSoft px-3 text-xs font-medium text-positive"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Duyệt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEkycDecision(entry.id, 'rejected')}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-dangerSoft px-3 text-xs font-medium text-danger"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Từ chối</span>
                  </button>
                </div>
              )}
            </div>
          ))}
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
