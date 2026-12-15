import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  PackageCheck,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  UserCheck,
  XCircle
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const QUEUE_STORAGE_KEY = 'unico_admin_ekyc_queue_v1';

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

function loadEkycQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return DEFAULT_EKYC_QUEUE;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_EKYC_QUEUE;
  } catch {
    return DEFAULT_EKYC_QUEUE;
  }
}

export default function AdminModerationPage({ onNotify }) {
  const navigate = useNavigate();
  const {
    user,
    orders,
    allListings,
    handleUpdateOrderStatus,
    handleApproveCurrentUserVerification
  } = useStore();

  const [activeTab, setActiveTab] = useState('disputes');
  const [ekycQueue, setEkycQueue] = useState(loadEkycQueue);
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [busyKey, setBusyKey] = useState('');
  const [listingQuery, setListingQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(ekycQueue));
    } catch {
      // ignore storage errors
    }
  }, [ekycQueue]);

  const disputedOrders = useMemo(
    () => orders.filter((o) => o.status === 'disputed'),
    [orders]
  );

  const resolvedDisputes = useMemo(
    () => orders.filter((o) => o.status !== 'disputed' && Boolean(o.resolutionNote)),
    [orders]
  );

  const escrowHoldingVolume = useMemo(
    () =>
      orders
        .filter(
          (o) =>
            o.paymentMode === 'knospay_escrow' &&
            ['escrow_holding', 'delivered', 'disputed'].includes(o.status)
        )
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
    [orders]
  );

  const currentUserPending = Boolean(
    user && !user.verified && user.verifiedMethod === 'pending_review'
  );

  const pendingEkycCount =
    ekycQueue.filter((item) => item.status === 'pending').length + (currentUserPending ? 1 : 0);

  const filteredListings = useMemo(() => {
    const q = listingQuery.trim().toLowerCase();
    if (!q) return allListings.slice(0, 24);
    return allListings
      .filter(
        (item) =>
          String(item.title || '').toLowerCase().includes(q) ||
          String(item.school || '').toLowerCase().includes(q) ||
          String(item.sellerName || '').toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [allListings, listingQuery]);

  async function resolveDispute(orderId, decision) {
    const key = `dispute-${orderId}`;
    if (busyKey) return;
    setBusyKey(key);
    const note = (resolutionNotes[orderId] || '').trim();
    try {
      if (decision === 'refund') {
        await handleUpdateOrderStatus(orderId, 'cancelled', {
          actorRole: 'arbiter',
          resolutionNote:
            note || 'Trọng tài KnosPay chấp thuận khiếu nại và hoàn tiền 100% về người mua.'
        });
        if (onNotify) onNotify('Đã phân xử hoàn tiền 100% cho người mua và khôi phục tồn kho');
      } else {
        await handleUpdateOrderStatus(orderId, 'completed', {
          actorRole: 'arbiter',
          resolutionNote:
            note || 'Trọng tài KnosPay đối chiếu đạt chuẩn và giải ngân cho người bán.'
        });
        if (onNotify) onNotify('Đã phân xử giải ngân cho người bán');
      }
      setResolutionNotes((prev) => ({ ...prev, [orderId]: '' }));
    } catch (err) {
      if (onNotify) onNotify(err.message || 'Không thể xử lý tranh chấp');
    } finally {
      setBusyKey('');
    }
  }

  function handleModerateEkyc(id, nextStatus) {
    setEkycQueue((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: nextStatus,
              reviewNote:
                nextStatus === 'approved'
                  ? 'Đã đối chiếu thẻ HSSV hợp lệ và mở khóa đăng bán.'
                  : 'Ảnh thẻ mờ/thiếu thông tin trường, yêu cầu tải lại.'
            }
          : item
      )
    );
    if (onNotify) {
      onNotify(
        nextStatus === 'approved'
          ? 'Đã duyệt hồ sơ thẻ HSSV trong hàng đợi'
          : 'Đã từ chối hồ sơ thẻ HSSV và gửi yêu cầu bổ sung'
      );
    }
  }

  function approveCurrentAccount() {
    if (!handleApproveCurrentUserVerification) return;
    handleApproveCurrentUserVerification();
    if (onNotify) {
      onNotify(`Đã duyệt xác thực HSSV cho tài khoản hiện tại (${user?.name})`);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Quay lại</span>
        </button>
        <div className="flex items-center gap-2">
          <Link
            to="/knospay"
            className="inline-flex h-8 items-center rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-secondary hover:text-ink"
          >
            Trung tâm KnosPay
          </Link>
          <Link
            to="/seller-center"
            className="inline-flex h-8 items-center rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-ink hover:border-borderStrong"
          >
            Kênh người bán
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warningSoft px-3 py-0.5 text-[11px] font-medium text-warning">
              <Scale className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>Bảng điều phối vận hành &amp; Kiểm duyệt UniCo</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-medium text-ink pt-1">
              Kiểm duyệt eKYC HSSV &amp; Trọng tài tranh chấp KnosPay
            </h1>
            <p className="text-xs sm:text-sm text-secondary max-w-2xl">
              Khép kín vòng đời nghiệp vụ: duyệt hồ sơ thẻ học sinh/sinh viên chờ xử lý và phân xử hoàn tiền/giải ngân đối với các đơn hàng đang đóng băng trên KnosPay.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-warning/30 bg-warningSoft/40 p-3.5 space-y-1">
            <div className="text-[11px] text-secondary">Tranh chấp cần phân xử</div>
            <div className="font-mono text-2xl font-medium text-warning">{disputedOrders.length}</div>
          </div>
          <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3.5 space-y-1">
            <div className="text-[11px] text-muted">Tiền KnosPay đang giữ</div>
            <div className="font-mono text-lg sm:text-xl font-medium text-positive">
              {escrowHoldingVolume.toLocaleString('vi-VN')}₫
            </div>
          </div>
          <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3.5 space-y-1">
            <div className="text-[11px] text-muted">Hồ sơ thẻ HSSV chờ duyệt</div>
            <div className="font-mono text-2xl font-medium text-ink">{pendingEkycCount}</div>
          </div>
          <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3.5 space-y-1">
            <div className="text-[11px] text-muted">Tin đăng toàn hệ thống</div>
            <div className="font-mono text-2xl font-medium text-ink">{allListings.length}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { id: 'disputes', label: `Trọng tài KnosPay (${disputedOrders.length})` },
            { id: 'ekyc', label: `Duyệt thẻ HSSV (${pendingEkycCount})` },
            { id: 'listings', label: `Giám sát tin đăng (${allListings.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-accent bg-accentSoft text-ink'
                  : 'border-borderSubtle bg-surfaceAlt/60 text-secondary hover:border-borderStrong'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {activeTab === 'disputes' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4 shadow-[var(--shadow-sm)]">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-warning" strokeWidth={1.7} />
              <h2 className="text-sm font-medium text-ink">
                Đơn hàng đang đóng băng chờ phân xử ({disputedOrders.length})
              </h2>
            </div>

            {disputedOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-borderSubtle bg-surfaceAlt/40 p-8 text-center text-xs text-secondary space-y-1.5">
                <CheckCircle2 className="mx-auto h-6 w-6 text-positive" strokeWidth={1.6} />
                <div className="font-medium text-ink">Không còn đơn tranh chấp tồn đọng</div>
                <p className="text-muted">
                  Tất cả khiếu nại KnosPay hiện đã được giải quyết hoặc chưa có đơn nào bị đóng băng.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {disputedOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-warning/30 bg-warningSoft/45 p-4 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-medium text-ink">
                          #{ord.orderCode}
                        </span>
                        <span className="font-mono font-medium text-accent">
                          {Number(ord.totalAmount).toLocaleString('vi-VN')}₫
                        </span>
                      </div>
                      <Link
                        to={`/orders/${encodeURIComponent(ord.id)}`}
                        className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent"
                      >
                        <span>Xem chi tiết đơn</span>
                        <ExternalLink className="h-3 w-3" strokeWidth={1.7} />
                      </Link>
                    </div>

                    <div className="text-secondary">
                      Người mua: <strong className="text-ink">{ord.buyerName}</strong> ({ord.buyerSchool}) · Món:{' '}
                      <strong className="text-ink">
                        {(ord.items || []).map((i) => i.title).join(', ')}
                      </strong>
                    </div>

                    <div className="rounded-lg border border-borderSubtle bg-surface p-3 space-y-1">
                      <div className="font-medium text-secondary">Nội dung khiếu nại từ người mua:</div>
                      <blockquote className="hanging-quote text-ink leading-relaxed">
                        {ord.disputeReason || 'Yêu cầu kiểm tra tình trạng bàn giao đơn hàng.'}
                      </blockquote>
                    </div>

                    <input
                      value={resolutionNotes[ord.id] || ''}
                      onChange={(e) =>
                        setResolutionNotes((prev) => ({ ...prev, [ord.id]: e.target.value }))
                      }
                      placeholder="Nhập ghi chú kết luận đối chiếu của Trọng tài KnosPay (tùy chọn)..."
                      className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-xs text-ink placeholder:text-muted"
                    />

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyKey === `dispute-${ord.id}`}
                        onClick={() => resolveDispute(ord.id, 'refund')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-danger px-3.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>Hoàn tiền 100% cho người mua</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `dispute-${ord.id}`}
                        onClick={() => resolveDispute(ord.id, 'release')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-positive px-3.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
                      >
                        <PackageCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>Giải ngân cho người bán</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {resolvedDisputes.length > 0 && (
            <section className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-3 shadow-[var(--shadow-sm)] text-xs">
              <h3 className="text-sm font-medium text-ink">
                Lịch sử tranh chấp đã phân xử ({resolvedDisputes.length})
              </h3>
              <div className="space-y-2">
                {resolvedDisputes.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borderSubtle bg-surfaceAlt/50 p-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-mono font-medium text-ink">
                        #{ord.orderCode} · {Number(ord.totalAmount).toLocaleString('vi-VN')}₫
                      </div>
                      <div className="text-secondary">{ord.resolutionNote}</div>
                    </div>
                    <Link
                      to={`/orders/${encodeURIComponent(ord.id)}`}
                      className="shrink-0 font-medium text-accent hover:underline"
                    >
                      Chi tiết →
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === 'ekyc' && (
        <section className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4 shadow-[var(--shadow-sm)] text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-positive" strokeWidth={1.7} />
              <h2 className="text-sm font-medium text-ink">
                Hàng đợi duyệt ảnh thẻ HSSV thủ công
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setEkycQueue(DEFAULT_EKYC_QUEUE);
                if (onNotify) onNotify('Đã đặt lại hàng đợi duyệt thẻ HSSV mẫu');
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-borderSubtle bg-surfaceAlt px-2.5 text-[11px] font-medium text-secondary hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
              <span>Đặt lại danh sách mẫu</span>
            </button>
          </div>

          {currentUserPending && (
            <div className="rounded-xl border border-accent/40 bg-accentSoft/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-warning" strokeWidth={1.7} />
                  <span className="font-medium text-ink">
                    Tài khoản hiện tại đang chờ duyệt: {user.name}
                  </span>
                </div>
                <span className="rounded-full bg-warningSoft px-2.5 py-0.5 text-[10px] font-medium text-warning">
                  Phiên của bạn
                </span>
              </div>
              <div className="text-secondary">
                {user.role} · {user.school} · <span className="font-mono">{user.contact}</span>
              </div>
              <button
                type="button"
                onClick={approveCurrentAccount}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-positive px-4 font-medium text-white hover:opacity-90"
              >
                <BadgeCheck className="h-4 w-4" strokeWidth={1.7} />
                <span>Duyệt xác thực HSSV ngay cho tài khoản này</span>
              </button>
            </div>
          )}

          <div className="space-y-3">
            {ekycQueue.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-borderSubtle bg-surfaceAlt/50 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-ink text-sm">{req.name}</div>
                    <div className="text-[11px] text-secondary">
                      {req.role} · {req.school} · <span className="font-mono">{req.contact}</span>
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      req.status === 'approved'
                        ? 'border-positive/30 bg-positiveSoft text-positive'
                        : req.status === 'rejected'
                          ? 'border-danger/30 bg-dangerSoft text-danger'
                          : 'border-warning/30 bg-warningSoft text-warning'
                    }`}
                  >
                    {req.status === 'approved'
                      ? 'Đã duyệt'
                      : req.status === 'rejected'
                        ? 'Từ chối'
                        : 'Chờ duyệt'}
                  </span>
                </div>

                <p className="text-secondary leading-relaxed">{req.note}</p>

                {req.reviewNote && (
                  <div className="rounded-lg border border-borderSubtle bg-surface px-3 py-2 text-[11px] text-ink">
                    Ghi chú duyệt: {req.reviewNote}
                  </div>
                )}

                {req.status === 'pending' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleModerateEkyc(req.id, 'approved')}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-positive px-3 font-medium text-white hover:opacity-90"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
                      <span>Chấp thuận thẻ HSSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerateEkyc(req.id, 'rejected')}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-danger/30 bg-dangerSoft px-3 font-medium text-danger hover:opacity-90"
                    >
                      <XCircle className="h-3.5 w-3.5" strokeWidth={1.7} />
                      <span>Yêu cầu tải lại</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'listings' && (
        <section className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4 shadow-[var(--shadow-sm)] text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-accent" strokeWidth={1.7} />
              <h2 className="text-sm font-medium text-ink">
                Giám sát tin đăng nội khu ({allListings.length})
              </h2>
            </div>
            <div className="input-shell flex h-9 w-full sm:w-72 items-center gap-2 rounded-lg border border-borderSubtle bg-surfaceAlt px-3">
              <Search className="h-3.5 w-3.5 text-muted shrink-0" strokeWidth={1.6} />
              <input
                type="text"
                value={listingQuery}
                onChange={(e) => setListingQuery(e.target.value)}
                placeholder="Lọc theo tên món, trường, người bán..."
                className="w-full bg-transparent text-xs text-ink placeholder:text-muted"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-borderSubtle text-muted">
                  <th className="py-2 pr-3 font-medium">Tin đăng</th>
                  <th className="py-2 px-3 font-medium">Trường</th>
                  <th className="py-2 px-3 font-medium">Người bán</th>
                  <th className="py-2 px-3 font-medium">Giá</th>
                  <th className="py-2 pl-3 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {filteredListings.map((item) => (
                  <tr key={item.id} className="hover:bg-surfaceAlt/40">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-ink line-clamp-1 max-w-xs">{item.title}</div>
                      <div className="text-[11px] text-muted">{item.category}</div>
                    </td>
                    <td className="py-2.5 px-3 text-secondary whitespace-nowrap">{item.school}</td>
                    <td className="py-2.5 px-3 text-secondary whitespace-nowrap">
                      {item.sellerName}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-ink whitespace-nowrap">
                      {Number(item.price || 0).toLocaleString('vi-VN')}₫
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                      <Link
                        to={`/listing/${item.id}`}
                        className="font-medium text-accent hover:underline"
                      >
                        Mở tin →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
