import { normalizeAssetUrl } from '../services/api';
import { useMemo, useState } from'react';
import PaymentCountdown from '../components/PaymentCountdown';
import { Link, useNavigate, useParams } from'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  MapPin,
  MessageSquare,
  Package,
  PackageCheck,
  QrCode,
  Scale,
  ShieldCheck,
  Star,
  Store,
  Truck
} from'lucide-react';
import { useStore } from'../context/StoreContext';
import {
  BlurTextSwap,
  ShakeContainer,
  SuccessCheck,
  triggerConfettiBurst
} from'../components/MotionPrimitives';

const STATUS_LABELS = {
  awaiting_payment: 'Chờ thanh toán',
  confirmed_pickup: 'Đã hẹn nhận tại trường',
  escrow_holding: 'KnosPay đang giữ tiền',
  paid: 'Đã thanh toán trực tiếp',
  delivered: 'Người bán đã bàn giao',
  completed: 'Hoàn tất · đã giải ngân',
  disputed: 'Đang khiếu nại · đóng băng',
  cancelled: 'Đã hủy · hoàn tiền'
};

const STATUS_BADGE_STYLES = {
  awaiting_payment: 'bg-surfaceAlt text-secondary',
  confirmed_pickup: 'bg-surfaceAlt text-ink',
  escrow_holding: 'bg-positiveSoft text-positive',
  paid: 'bg-surfaceAlt text-ink',
  delivered: 'bg-accentSoft text-accent',
  completed: 'bg-positiveSoft text-positive',
  disputed: 'bg-warningSoft text-warning',
  cancelled: 'bg-dangerSoft text-danger'
};

function formatDateTime(iso) {
  if (!iso) return'';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return'';
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function getTimelineSteps(ord) {
  const isEscrow = ord.paymentMode ==='knospay_escrow';
  const step2Label = isEscrow
    ? 'KnosPay giữ tiền'
    : ord.paymentMethod ==='Campus COD'
      ? 'Hẹn nhận tại trường'
      : 'Đã thanh toán';
  const step4Label = isEscrow ? 'Hoàn tất & giải ngân' : 'Hoàn tất đơn';

  const steps = [
    { key: 'created', label: 'Đặt đơn'},
    { key: 'funded', label: step2Label },
    { key: 'delivered', label: 'Bàn giao'},
    { key: 'completed', label: step4Label }
  ];

  let activeIndex = 0;
  if (ord.status ==='awaiting_payment') activeIndex = 0;
  else if (['escrow_holding','paid','confirmed_pickup'].includes(ord.status)) activeIndex = 1;
  else if (ord.status ==='delivered') activeIndex = 2;
  else if (ord.status ==='completed') activeIndex = 3;
  else if (ord.status ==='disputed') activeIndex = 2;
  else if (ord.status ==='cancelled') activeIndex = -1;

  return { steps, activeIndex };
}

export default function OrderDetailPage({ onNotify }) {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const {
    user,
    isAdminAccount,
    orders,
    allListings,
    handleConfirmPayment,
    handleUpdateOrderStatus,
    handleCreateReview,
    refreshAll
  } = useStore();

  const decodedId = useMemo(() => {
    if (!orderId) return '';
    try {
      return decodeURIComponent(orderId);
    } catch {
      return orderId;
    }
  }, [orderId]);
  const ord = useMemo(
    () =>
      orders.find(
        (o) =>
          o.id === decodedId ||
          String(o.orderCode ||'').toLowerCase() === decodedId.toLowerCase()
      ) || null,
    [orders, decodedId]
  );

  const [busy, setBusy] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeShakeKey, setDisputeShakeKey] = useState(0);
  const [reviewShakeKey, setReviewShakeKey] = useState(0);
  const [reviewForm, setReviewForm] = useState({
    listingId: '',
    listingTitle: '',
    rating: 5,
    comment: ''
  });

  const currentUserId = user?.id ||'guest';

  const myListingIds = useMemo(() => {
    if (!user?.id) return new Set();
    return new Set(allListings.filter((l) => l.sellerId === user.id).map((l) => l.id));
  }, [allListings, user?.id]);

  if (!ord) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] text-muted">
          <Package className="h-5 w-5" strokeWidth={1.6} />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-medium text-ink">Không tìm thấy đơn hàng</h1>
          <p className="text-xs text-secondary">
            Mã đơn <span className="font-mono text-ink">{decodedId}</span> không tồn tại hoặc chưa được đồng bộ.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Link
            to="/orders"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas"
          >
            Quay về danh sách đơn mua
          </Link>
          <Link
            to="/seller-center"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surface px-4 text-xs font-medium text-ink"
          >
            Vào Kênh người bán
          </Link>
        </div>
      </div>
    );
  }

  const isEscrow = ord.paymentMode ==='knospay_escrow';
  const isBuyer = (ord.buyerId ||'guest') === currentUserId;
  const isSeller = Boolean(
    user?.id &&
      ((Array.isArray(ord.sellerIds) && ord.sellerIds.includes(user.id)) ||
        (ord.items || []).some((it) => it.sellerId === user.id || myListingIds.has(it.id)))
  );

  if (!isBuyer && !isSeller && !isAdminAccount) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] text-muted">
          <Package className="h-5 w-5" strokeWidth={1.6} />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-medium text-ink">Bạn không có quyền xem đơn hàng này</h1>
          <p className="text-xs text-secondary">
            Chỉ người mua, người bán liên quan hoặc Quản trị viên mới có thể xem chi tiết đơn <span className="font-mono text-ink">#{ord.orderCode}</span>.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Link
            to="/orders"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas"
          >
            Quay về danh sách đơn mua
          </Link>
          <Link
            to="/seller-center"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surface px-4 text-xs font-medium text-ink"
          >
            Vào Kênh người bán
          </Link>
        </div>
      </div>
    );
  }
  const firstItem = (ord.items || [])[0] || null;
  const reviewedIds = Array.isArray(ord.reviewedItemIds) ? ord.reviewedItemIds : [];
  const unreviewedItems = (ord.items || []).filter((it) => !reviewedIds.includes(it.id));
  const { steps, activeIndex } = getTimelineSteps(ord);

  const historyEntries =
    Array.isArray(ord.statusHistory) && ord.statusHistory.length > 0
      ? ord.statusHistory
      : [
          {
            status: 'created',
            label: 'Đơn hàng được khởi tạo',
            at: ord.createdAt
          },
          ...(ord.paidAt
            ? [
                {
                  status: isEscrow ? 'escrow_holding' : 'paid',
                  label: isEscrow
                    ? 'KnosPay đã xác nhận giữ tiền trung gian'
                    : 'Đã ghi nhận thanh toán',
                  at: ord.paidAt
                }
              ]
            : []),
          ...(ord.disputedAt
            ? [
                {
                  status: 'disputed',
                  label: 'Người mua mở khiếu nại · đóng băng tiền',
                  at: ord.disputedAt
                }
              ]
            : []),
          ...(ord.releasedAt
            ? [
                {
                  status: 'completed',
                  label: 'Hoàn tất đơn & giải ngân cho người bán',
                  at: ord.releasedAt
                }
              ]
            : [])
        ];

  async function onConfirmPayment(evt) {
    if (busy) return;
    setBusy(true);
    try {
      await handleConfirmPayment(ord.id);
      triggerConfettiBurst(evt?.currentTarget);
      if (onNotify) {
        onNotify(
          isEscrow
            ?`KnosPay đã nhận và giữ tiền an toàn cho đơn #${ord.orderCode}`
            :`Đã xác nhận thanh toán đơn #${ord.orderCode}`
        );
      }
    } catch (err) {
      if (onNotify) onNotify(err.message ||'Không thể xác nhận thanh toán');
    } finally {
      setBusy(false);
    }
  }

  async function onChangeStatus(nextStatus, label, opts = {}, originEl = null) {
    if (busy) return false;
    setBusy(true);
    try {
      await handleUpdateOrderStatus(ord.id, nextStatus, opts);
      if (nextStatus ==='completed') {
        triggerConfettiBurst(originEl);
      }
      if (onNotify) onNotify(label);
      return true;
    } catch (err) {
      if (onNotify) onNotify(err.message ||'Lỗi cập nhật trạng thái đơn');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onSubmitDispute(e) {
    e.preventDefault();
    const reason = disputeReason.trim();
    if (!reason) {
      setDisputeShakeKey((k) => k + 1);
      if (onNotify) onNotify('Vui lòng nhập lý do khiếu nại để KnosPay đối chiếu');
      return;
    }
    const ok = await onChangeStatus(
      'disputed',
      `KnosPay đã đóng băng tiền và tiếp nhận khiếu nại đơn #${ord.orderCode}`,
      { actorRole: 'buyer', disputeReason: reason }
    );
    if (ok) {
      setDisputeReason('');
      setShowDisputeForm(false);
    }
  }

  async function onSubmitReview(e) {
    e.preventDefault();
    if (!reviewForm.listingId || busy) return;
    if (!reviewForm.comment.trim()) {
      setReviewShakeKey((k) => k + 1);
      if (onNotify) onNotify('Vui lòng nhập nội dung nhận xét trước khi gửi');
      return;
    }
    setBusy(true);
    try {
      await handleCreateReview({
        orderId: ord.id,
        listingId: reviewForm.listingId,
        rating: reviewForm.rating,
        comment: reviewForm.comment
      });
      setReviewForm({ listingId: '', listingTitle: '', rating: 5, comment: ''});
      if (onNotify) onNotify('Đã gửi đánh giá cho người bán');
    } catch (err) {
      if (onNotify) onNotify(err.message ||'Lỗi gửi đánh giá');
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    const url =`${window.location.origin}${window.location.pathname}#/orders/${encodeURIComponent(ord.id)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        if (onNotify) onNotify(`Đã sao chép đường dẫn đơn #${ord.orderCode}`);
      }
    } catch {
      if (onNotify) onNotify(`Mã đơn: #${ord.orderCode}`);
    }
  }

  return (
    <div className="w-full py-1 sm:py-2 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-secondary hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Quay lại</span>
          </button>
          <Link
            to="/orders"
            className="inline-flex h-8 items-center rounded-lg bg-surface px-3 text-xs font-medium text-secondary hover:text-ink transition-colors"
          >
            Tất cả đơn mua
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink transition-colors"
          >
            <Copy className="h-3.5 w-3.5 text-secondary" strokeWidth={1.6} />
            <span>Sao chép link đơn</span>
          </button>
          <Link
            to="/knospay"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-positive transition-colors"
          >
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>Chính sách KnosPay</span>
          </Link>
        </div>
      </div>

      <section className="rounded-2xl bg-surface p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-lg sm:text-xl font-medium text-ink">
                Đơn #{ord.orderCode}
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-medium ${
                  isEscrow
                    ? 'bg-positiveSoft text-positive'
                    : 'bg-surfaceAlt text-secondary'
                }`}
              >
                {isEscrow && <ShieldCheck className="h-3 w-3" strokeWidth={1.7} />}
                {isEscrow ? 'KnosPay Escrow' :`Trực tiếp · ${ord.paymentMethod}`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                Tạo lúc: {formatDateTime(ord.createdAt)}
              </span>
              <span>
                Người mua: <strong className="font-medium text-ink">{ord.buyerName}</strong> ({ord.buyerSchool})
              </span>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors duration-200 ${
              STATUS_BADGE_STYLES[ord.status] ||'bg-surfaceAlt text-ink'
            }`}
          >
            {ord.status ==='completed'&& <SuccessCheck size={14} />}
            <BlurTextSwap
              text={STATUS_LABELS[ord.status] || ord.status}
              swapKey={`${ord.id}-${ord.status}`}
            />
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {steps.map((step, idx) => {
            const done = activeIndex >= idx && ord.status !=='cancelled';
            const isDisputedStep = ord.status ==='disputed'&& idx === 2;
            return (
              <div
                key={step.key}
                className={`rounded-xl px-3 py-2.5 text-xs space-y-1 ${
                  isDisputedStep
                    ? 'bg-warningSoft/70 text-warning'
                    : done
                      ? 'bg-positiveSoft/50 text-ink'
                      : 'bg-surfaceAlt/40 text-muted'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px]">0{idx + 1}</span>
                  {isDisputedStep ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-warning" strokeWidth={1.7} />
                  ) : done ? (
                    <Check className="h-3.5 w-3.5 text-positive" strokeWidth={2} />
                  ) : null}
                </div>
                <div className="font-medium leading-snug">{step.label}</div>
              </div>
            );
          })}
        </div>

        {ord.status ==='disputed'&& (
          <div className="rounded-xl bg-warningSoft/80 p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-medium text-warning">
                <Scale className="h-4 w-4" strokeWidth={1.7} />
                <span>Đơn đang trong quy trình Tranh chấp &amp; Đóng băng KnosPay</span>
              </div>
              {isAdminAccount && (
                <Link
                  to="/admin?tab=disputes"
                  className="inline-flex h-7 items-center rounded-md bg-surface px-2.5 font-medium text-ink"
                >
                  Mở bảng Trọng tài →
                </Link>
              )}
            </div>
            {ord.disputeReason && (
              <blockquote className="hanging-quote text-ink leading-relaxed">
                {ord.disputeReason}
              </blockquote>
            )}
            <p className="text-[11px] text-secondary">
              Khoản tiền {Number(ord.totalAmount).toLocaleString('vi-VN')}₫ đang được giữ an toàn cho đến khi Trọng tài UniCo ra phán quyết hoàn tiền hoặc giải ngân.
            </p>
          </div>
        )}

        {ord.resolutionNote && (
          <div className="rounded-xl bg-positiveSoft/70 p-4 text-xs text-positive space-y-1">
            <div className="font-medium">Kết luận Trọng tài KnosPay</div>
            <p className="text-ink leading-relaxed">{ord.resolutionNote}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {isBuyer && ord.status ==='awaiting_payment'&& (
            <button
              type="button"
              disabled={busy}
              onClick={(e) => onConfirmPayment(e)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-positive px-4 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
              <span>{isEscrow ? 'Xác nhận chuyển tiền vào KnosPay' : 'Xác nhận đã thanh toán'}</span>
            </button>
          )}

          {isSeller && ['escrow_holding','paid','confirmed_pickup'].includes(ord.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onChangeStatus('delivered',`Đã cập nhật đã bàn giao đơn #${ord.orderCode}`, {
                  actorRole: 'seller'
                })
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
            >
              <Truck className="h-4 w-4" strokeWidth={1.6} />
              <span>Đánh dấu đã bàn giao hàng / file</span>
            </button>
          )}

          {isBuyer && ['escrow_holding','paid','confirmed_pickup','delivered'].includes(ord.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={(e) =>
                onChangeStatus(
                  'completed',
                  isEscrow
                    ?`Đã xác nhận nhận hàng & giải ngân KnosPay đơn #${ord.orderCode}`
                    :`Đã hoàn tất đơn #${ord.orderCode}`,
                  { actorRole: 'buyer'},
                  e.currentTarget
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
            >
              <PackageCheck className="h-4 w-4" strokeWidth={1.6} />
              <span>{isEscrow ? 'Đã nhận hàng & giải ngân KnosPay' : 'Xác nhận hoàn tất'}</span>
            </button>
          )}

          {isBuyer && isEscrow && ['escrow_holding','delivered'].includes(ord.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setShowDisputeForm((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-warningSoft px-3.5 text-xs font-medium text-warning disabled:opacity-50"
            >
              <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>{showDisputeForm ? 'Đóng khung khiếu nại' : 'Mở khiếu nại / Đóng băng tiền'}</span>
            </button>
          )}

          {isBuyer &&
            (ord.status ==='awaiting_payment'|| (!isEscrow && ord.status ==='confirmed_pickup')) && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onChangeStatus('cancelled',`Đã hủy đơn #${ord.orderCode} và khôi phục tồn kho`, {
                    actorRole: 'buyer'
                  })
                }
                className="inline-flex h-9 items-center rounded-lg bg-surface px-3.5 text-xs font-medium text-secondary hover:text-danger disabled:opacity-50"
              >
                Hủy đơn
              </button>
            )}

          {firstItem?.id && (
            <Link
              to={`/messages?listingId=${encodeURIComponent(firstItem.id)}${isSeller && !isBuyer && ord.buyerId ? `&buyerId=${encodeURIComponent(ord.buyerId)}` : ''}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surfaceAlt px-3.5 text-xs font-medium text-ink"
            >
              <MessageSquare className="h-3.5 w-3.5 text-secondary" strokeWidth={1.6} />
              <span>Nhắn tin trao đổi</span>
            </Link>
          )}
        </div>

        {showDisputeForm && (
          <ShakeContainer shakeKey={disputeShakeKey}>
            <form
              noValidate
              onSubmit={onSubmitDispute}
              className="rounded-xl bg-surfaceAlt/60 p-4 space-y-3 text-xs"
            >
              <div className="font-medium text-warning">
                Mô tả chi tiết lý do yêu cầu KnosPay đóng băng tiền
              </div>
              <textarea
                rows={3}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="VD: Sản phẩm bị thiếu phụ kiện, không đúng tình trạng mô tả hoặc trễ hạn bàn giao file slide..."
                className="w-full rounded-lg bg-surface p-3 text-xs text-ink placeholder:text-muted"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDisputeForm(false)}
                  className="h-8 rounded-lg px-3 text-xs text-muted hover:text-ink"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-8 rounded-lg bg-warning px-4 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                >
                  Gửi khiếu nại &amp; đóng băng
                </button>
              </div>
            </form>
          </ShakeContainer>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <section className="rounded-2xl bg-surface p-5 space-y-3.5 shadow-[var(--shadow-sm)] text-xs">
            <h2 className="text-sm font-medium text-ink">Sản phẩm / Dịch vụ trong đơn</h2>
            <div className="space-y-2.5">
              {(ord.items || []).map((item) => (
                <div
                  key={`${ord.id}-${item.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-surfaceAlt/50 p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image && (
                      <img
                        src={normalizeAssetUrl(item.image)}
                        alt={item.title}
                        className="h-14 w-14 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <Link
                        to={`/listing/${item.id}`}
                        className="font-medium text-ink hover:text-accent truncate block"
                      >
                        {item.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                        {item.sellerId ? (
                          <Link
                            to={`/seller/${encodeURIComponent(item.sellerId)}?seller=${encodeURIComponent(item.sellerName || '')}`}
                            className="inline-flex items-center gap-1 hover:text-ink"
                          >
                            <Store className="h-3 w-3" strokeWidth={1.6} />
                            <span>{item.sellerName}</span>
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Store className="h-3 w-3" strokeWidth={1.6} />
                            <span>{item.sellerName}</span>
                          </span>
                        )}
                        <span>· SL: x{item.qty || 1}</span>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 font-mono font-medium text-ink">
                    {(Number(item.price) * Number(item.qty || 1)).toLocaleString('vi-VN')}₫
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 space-y-1.5">
              <div className="flex justify-between text-secondary">
                <span>Tạm tính</span>
                <span className="font-mono text-ink">
                  {Number(ord.subtotal || ord.totalAmount || 0).toLocaleString('vi-VN')}₫
                </span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Phí bảo vệ KnosPay</span>
                <span className="font-mono text-positive">
                  {Number(ord.knosPayFee || 0).toLocaleString('vi-VN')}₫
                </span>
              </div>
              <div className="flex justify-between text-sm font-medium pt-1">
                <span className="text-ink">Tổng thanh toán</span>
                <span className="font-mono text-accent">
                  {Number(ord.totalAmount || 0).toLocaleString('vi-VN')}₫
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-surface p-5 space-y-3 shadow-[var(--shadow-sm)] text-xs">
            <h2 className="text-sm font-medium text-ink">Thông tin giao nhận &amp; yêu cầu</h2>
            <div className="space-y-2 text-secondary">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-muted mt-0.5" strokeWidth={1.6} />
                <div>
                  <span className="text-muted">Điểm hẹn / ghi chú giao nhận: </span>
                  <span className="font-medium text-ink">
                    {ord.pickupNote ||'Thỏa thuận trực tiếp tại cổng trường / KTX'}
                  </span>
                </div>
              </div>
              {ord.desiredDeadline && (
                <div className="flex items-start gap-2">
                  <Calendar className="h-4 w-4 shrink-0 text-muted mt-0.5" strokeWidth={1.6} />
                  <div>
                    <span className="text-muted">Hạn bàn giao mong muốn: </span>
                    <span className="font-medium text-ink">{ord.desiredDeadline}</span>
                  </div>
                </div>
              )}
              {ord.orderRequirement && (
                <div className="flex items-start gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-muted mt-0.5" strokeWidth={1.6} />
                  <div>
                    <span className="text-muted">Yêu cầu chi tiết: </span>
                    <span className="font-medium text-ink">{ord.orderRequirement}</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {isBuyer && ord.status ==='completed'&& unreviewedItems.length > 0 && (
            <section className="rounded-2xl bg-surface p-5 space-y-3 shadow-[var(--shadow-sm)] text-xs">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-warning" strokeWidth={1.7} />
                <h2 className="text-sm font-medium text-ink">Đánh giá người bán</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {unreviewedItems.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() =>
                      setReviewForm({
                        listingId: it.id,
                        listingTitle: it.title,
                        rating: 5,
                        comment: ''
                      })
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      reviewForm.listingId === it.id
                        ? 'bg-accentSoft text-ink'
                        : 'bg-surfaceAlt text-secondary hover:text-ink'
                    }`}
                  >
                    Đánh giá: {it.title.slice(0, 32)}
                  </button>
                ))}
              </div>
              {reviewForm.listingId && (
                <ShakeContainer shakeKey={reviewShakeKey}>
                  <form noValidate onSubmit={onSubmitReview} className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-ink truncate">{reviewForm.listingTitle}</span>
                      <select
                        value={reviewForm.rating}
                        onChange={(e) =>
                          setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                        }
                        className="h-8 rounded-lg bg-surfaceAlt px-2 text-xs text-ink"
                      >
                        <option value={5}>5 sao · Rất hài lòng</option>
                        <option value={4}>4 sao · Tốt</option>
                        <option value={3}>3 sao · Ổn</option>
                        <option value={2}>2 sao · Chưa đạt</option>
                        <option value={1}>1 sao · Kém</option>
                      </select>
                    </div>
                    <input
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      placeholder="Chia sẻ trải nghiệm giao nhận tại trường hoặc chất lượng sản phẩm..."
                      className="h-9 w-full rounded-lg bg-surfaceAlt px-3 text-xs text-ink placeholder:text-muted"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busy}
                        className="h-8 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
                      >
                        Gửi đánh giá
                      </button>
                    </div>
                  </form>
                </ShakeContainer>
              )}
            </section>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          {ord.status ==='awaiting_payment'&& ord.paymentPayload && (
            <section className="rounded-2xl bg-surface p-5 space-y-3 shadow-[var(--shadow-sm)] text-xs">
              <div className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-accent" strokeWidth={1.7} />
                <h2 className="text-sm font-medium text-ink">
                  Mã QR thanh toán ({ord.paymentPayload.provider || ord.paymentMethod})
                </h2>
              </div>
              <PaymentCountdown
                order={ord}
                variant="banner"
                onExpired={() => refreshAll().catch(() => {})}
              />
              {(ord.paymentPayload.qrUrl || ['VietQR', 'MoMo', 'ZaloPay'].includes(ord.paymentPayload.provider)) && (() => {
                const provider = ord.paymentPayload.provider || ord.paymentMethod || 'VietQR';
                const isEscrowOrder = ord.paymentMode === 'knospay_escrow';
                const transferContent = ord.paymentPayload.transferContent || `${isEscrowOrder ? 'KNOSPAY' : 'UNICO'} ${ord.orderCode}`;
                const amt = Math.max(1000, Math.round(Number(ord.totalAmount) || 0));
                const qrSrc =
                  ord.paymentPayload.qrUrl ||
                  `https://img.vietqr.io/image/MB-0123456789-compact2.png?amount=${amt}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(isEscrowOrder ? 'KNOSPAY ESCROW UNICO' : 'UNICO MARKETPLACE')}`;
                const isDemoQr = Boolean(ord.paymentPayload.isDemo || ord.paymentPayload.unconfigured || !ord.paymentPayload.qrUrl);
                const providerMeta = {
                  VietQR: { logo: './partners/vietqr.svg', cls: 'h-4', hint: 'Mở app ngân hàng → Quét mã VietQR' },
                  MoMo: { logo: './partners/momo.svg', cls: 'h-5 w-5 rounded-[4px]', hint: 'Mở MoMo → Quét mã đa năng' },
                  ZaloPay: { logo: './partners/zalopay.svg', cls: 'h-4', hint: 'Mở ZaloPay → Quét mã đa năng' }
                }[provider] || { logo: './partners/vietqr.svg', cls: 'h-4', hint: 'Quét mã VietQR đa năng' };
                return (
                  <div className="mx-auto flex w-fit max-w-full flex-col items-center gap-2 rounded-xl bg-white p-3 text-[#14141A]">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#4A4A5A]">
                      <img src={providerMeta.logo} alt={provider} className={`${providerMeta.cls} object-contain`} />
                      <span>{providerMeta.hint}</span>
                    </div>
                    <img
                      src={qrSrc}
                      alt={`QR ${provider} ${ord.orderCode}`}
                      className="h-44 w-44 object-contain"
                    />
                    {isDemoQr && (
                      <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-center text-[11px] text-amber-900 max-w-[260px]">
                        <div className="font-semibold">Chế độ QR Demo · Không chuyển tiền thật</div>
                      </div>
                    )}
                    {ord.paymentPayload.deeplinkHint && (
                      <a
                        href={ord.paymentPayload.deeplinkHint}
                        className="inline-flex items-center rounded-md bg-[#F2F2F7] px-3 py-1 text-[11px] font-medium text-[#14141A] hover:bg-[#E5E5EE] transition-colors"
                      >
                        Mở ứng dụng {provider}
                      </a>
                    )}
                  </div>
                );
              })()}
              <div className="space-y-1.5 rounded-xl bg-surfaceAlt/60 p-3">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Nội dung CK:</span>
                  <span className="font-mono font-medium text-ink">
                    {ord.paymentPayload.transferContent}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Số tiền:</span>
                  <span className="font-mono font-medium text-ink">
                    {Number(ord.totalAmount).toLocaleString('vi-VN')}₫
                  </span>
                </div>
              </div>
            </section>
          )}

          <section className="rounded-2xl bg-surface p-5 space-y-3.5 shadow-[var(--shadow-sm)] text-xs">
            <h2 className="text-sm font-medium text-ink">Nhật ký trạng thái đơn hàng</h2>
            <ol className="space-y-3 pl-4 ml-1.5">
              {historyEntries.map((ev, i) => (
                <li key={`${ev.status}-${i}`} className="relative space-y-0.5">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-accent"/>
                  <div className="font-medium text-ink">
                    {ev.note || ev.label || STATUS_LABELS[ev.status] || ev.status}
                  </div>
                  {(ev.at || ev.timestamp) && (
                    <div className="font-mono text-[11px] text-muted">
                      {formatDateTime(ev.at || ev.timestamp)}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
