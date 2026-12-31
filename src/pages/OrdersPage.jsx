import { normalizeAssetUrl } from '../services/api';
import { useEffect, useMemo, useState } from'react';
import PaymentCountdown from '../components/PaymentCountdown';
import { Link, useNavigate, useSearchParams } from'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  Package,
  PackageCheck,
  QrCode,
  ShieldCheck,
  Star
} from'lucide-react';
import { useStore } from'../context/StoreContext';
import AnalyticsBento from '../components/AnalyticsBento';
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

function formatOrderTime(iso) {
  if (!iso) return'';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return'';
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit'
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
    { id: 'created', label: 'Chờ thanh toán'},
    { id: 'held', label: step2Label },
    { id: 'delivered', label: 'Đã bàn giao'},
    { id: 'completed', label: step4Label }
  ];

  let activeIndex = 0;
  if (ord.status ==='awaiting_payment') activeIndex = 0;
  else if (ord.status ==='escrow_holding'|| ord.status ==='confirmed_pickup'|| ord.status ==='paid') activeIndex = 1;
  else if (ord.status ==='delivered') activeIndex = 2;
  else if (ord.status ==='completed') activeIndex = 3;
  else if (ord.status ==='disputed') activeIndex = 2;
  else if (ord.status ==='cancelled') activeIndex = -1;

  return { steps, activeIndex };
}

function OrderTimeline({ ord }) {
  const { steps, activeIndex } = getTimelineSteps(ord);
  const isDisputed = ord.status ==='disputed';
  const isCancelled = ord.status ==='cancelled';

  return (
    <div className="rounded-xl bg-surface/95 shadow-[var(--shadow-sm)] p-3 space-y-2.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {steps.map((step, idx) => {
          const done = !isCancelled && activeIndex > idx;
          const current = !isCancelled && activeIndex === idx;
          return (
            <div
              key={step.id}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] ${
                isDisputed && current
                  ? 'bg-warningSoft text-warning'
                  : done
                    ? 'bg-positiveSoft/70 text-positive'
                    : current
                      ? 'bg-accentSoft text-accent font-medium'
                      : 'bg-surfaceAlt/50 text-muted'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] ${
                  done
                    ? 'bg-positive text-white'
                    : current
                      ? isDisputed
                        ? 'bg-warning text-white'
                        : 'bg-accent text-white'
                      : 'bg-surface text-muted'
                }`}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={2.2} /> : idx + 1}
              </span>
              <span className="truncate">{step.label}</span>
            </div>
          );
        })}
      </div>

      {Array.isArray(ord.statusHistory) && ord.statusHistory.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted pt-1">
          {ord.statusHistory.map((step, idx) => (
            <span
              key={`${step.status}-${idx}`}
              className="inline-flex items-center gap-1 rounded-md bg-surfaceAlt px-2 py-0.5"
            >
              <span className="font-medium text-ink">{STATUS_LABELS[step.status] || step.status}</span>
              <span className="font-mono tabular-nums">· {formatOrderTime(step.at)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage({ onNotify }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    orders,
    user,
    setWorkspaceMode,
    handleConfirmPayment,
    handleUpdateOrderStatus,
    handleCreateReview,
    refreshAll
  } = useStore();

  const highlightedOrderId = searchParams.get('orderId') ||'';
  const [statusFilter, setStatusFilter] = useState('all');
  const [openQrOrderId, setOpenQrOrderId] = useState('');
  const [reviewForm, setReviewForm] = useState({
    orderId: '',
    listingId: '',
    listingTitle: '',
    rating: 5,
    comment: ''
  });
  const [disputeForm, setDisputeForm] = useState({ orderId: '', reason: ''});
  const [disputeShakeKey, setDisputeShakeKey] = useState(0);
  const [reviewShakeKey, setReviewShakeKey] = useState(0);
  const [busyOrderId, setBusyOrderId] = useState('');

  const currentBuyerId = user?.id ||'guest';

  const myOrders = useMemo(
    () =>
      orders.filter((ord) => {
        const ordBuyerId = ord.buyerId ||'guest';
        return ordBuyerId === currentBuyerId;
      }),
    [orders, currentBuyerId]
  );

  const counts = useMemo(() => {
    const awaiting = myOrders.filter((o) => o.status ==='awaiting_payment').length;
    const active = myOrders.filter((o) =>
      ['confirmed_pickup','escrow_holding','paid','delivered'].includes(o.status)
    ).length;
    const completed = myOrders.filter((o) => o.status ==='completed').length;
    const issues = myOrders.filter((o) => ['disputed','cancelled'].includes(o.status)).length;
    return { all: myOrders.length, awaiting, active, completed, issues };
  }, [myOrders]);

  const filteredOrders = useMemo(() => {
    if (highlightedOrderId && statusFilter !=='all') {
      // Giữ bộ lọc người dùng đã chọn
    }
    return myOrders.filter((ord) => {
      if (statusFilter ==='awaiting') return ord.status ==='awaiting_payment';
      if (statusFilter ==='active') {
        return ['confirmed_pickup','escrow_holding','paid','delivered'].includes(ord.status);
      }
      if (statusFilter ==='completed') return ord.status ==='completed';
      if (statusFilter ==='issues') return ['disputed','cancelled'].includes(ord.status);
      return true;
    });
  }, [myOrders, statusFilter, highlightedOrderId]);

  useEffect(() => {
    if (!highlightedOrderId) return;
    const el = document.getElementById(`order-card-${highlightedOrderId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center'});
    }
  }, [highlightedOrderId, filteredOrders.length]);


  async function onConfirmPayment(ord, evt) {
    if (busyOrderId) return;
    setBusyOrderId(ord.id);
    try {
      await handleConfirmPayment(ord.id);
      setOpenQrOrderId('');
      triggerConfettiBurst(evt?.currentTarget);
      if (onNotify) {
        onNotify(
          ord.paymentMode ==='knospay_escrow'
            ?`KnosPay đã nhận và đang giữ tiền an toàn cho đơn #${ord.orderCode}`
            :`Đã xác nhận thanh toán cho đơn #${ord.orderCode}`
        );
      }
    } catch (err) {
      if (onNotify) onNotify(err.message ||'Không thể xác nhận thanh toán');
    } finally {
      setBusyOrderId('');
    }
  }

  async function changeStatus(orderId, nextStatus, label, opts = {}, originEl = null) {
    if (busyOrderId) return false;
    setBusyOrderId(orderId);
    try {
      await handleUpdateOrderStatus(orderId, nextStatus, { actorRole: 'buyer', ...opts });
      if (nextStatus ==='completed') {
        triggerConfettiBurst(originEl);
      }
      if (onNotify) onNotify(label);
      return true;
    } catch (err) {
      if (onNotify) onNotify(err.message ||'Lỗi cập nhật đơn hàng');
      return false;
    } finally {
      setBusyOrderId('');
    }
  }

  async function submitDispute(e, ord) {
    e.preventDefault();
    const reason = disputeForm.reason.trim();
    if (!reason) {
      setDisputeShakeKey((k) => k + 1);
      if (onNotify) onNotify('Vui lòng mô tả lý do để KnosPay đối chiếu');
      return;
    }
    const ok = await changeStatus(
      ord.id,
      'disputed',
      `KnosPay đã đóng băng tiền và tiếp nhận khiếu nại đơn #${ord.orderCode}`,
      { disputeReason: reason }
    );
    if (ok) {
      setDisputeForm({ orderId: '', reason: ''});
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    if (busyOrderId) return;
    if (!reviewForm.comment.trim()) {
      setReviewShakeKey((k) => k + 1);
      if (onNotify) onNotify('Vui lòng nhập nội dung nhận xét trước khi gửi');
      return;
    }
    setBusyOrderId(reviewForm.orderId);
    try {
      await handleCreateReview({
        orderId: reviewForm.orderId,
        listingId: reviewForm.listingId,
        rating: reviewForm.rating,
        comment: reviewForm.comment
      });
      setReviewForm({ orderId: '', listingId: '', listingTitle: '', rating: 5, comment: ''});
      if (onNotify) onNotify('Đã gửi đánh giá cho người bán');
    } catch (err) {
      if (onNotify) onNotify(err.message ||'Lỗi gửi đánh giá');
    } finally {
      setBusyOrderId('');
    }
  }

  async function copyOrderLink(ord) {
    setSearchParams({ orderId: ord.id }, { replace: true });
    const url =`${window.location.origin}${window.location.pathname}#/orders/${encodeURIComponent(ord.id)}`;
    try {
      if (navigator.clipboard?.writeText) { 
        await navigator.clipboard.writeText(url);
        if (onNotify) onNotify(`Đã sao chép liên kết theo dõi đơn #${ord.orderCode}`);
      }
    } catch {
      if (onNotify) onNotify(`Đã chọn đơn #${ord.orderCode} trên URL`);
    }
  }

  return (
    <div className="w-full py-1 sm:py-2 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-surface px-2.5 text-xs font-medium text-secondary hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Khám phá</span>
          </button>
          <div>
            <h1 className="text-base sm:text-xl font-medium text-ink">
              Đơn hàng của tôi &amp; Theo dõi KnosPay
            </h1>
            <p className="text-xs text-muted">
              Tài khoản:{' '}
              <span className="font-medium text-ink">
                {user ?`${user.name} (${user.school})`: 'Khách chưa xác thực'}
              </span>
            </p>
          </div>
        </div>

        <Link
          to="/profile"
          className="inline-flex h-8 items-center rounded-lg bg-surface px-3 text-xs font-medium text-ink transition-colors"
        >
          Hồ sơ cá nhân
        </Link>
      </div>

      <AnalyticsBento mode="buyer" orders={myOrders} />

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {[
          { id: 'all', label: 'Tất cả', count: counts.all },
          { id: 'awaiting', label: 'Chờ thanh toán', count: counts.awaiting },
          { id: 'active', label: 'Đang xử lý / Giữ tiền', count: counts.active },
          { id: 'completed', label: 'Hoàn tất', count: counts.completed },
          { id: 'issues', label: 'Khiếu nại / Đã hủy', count: counts.issues }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
              statusFilter === tab.id
                ? 'bg-ink text-canvas'
                : 'bg-surface text-secondary hover:text-ink'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 font-mono text-[10px] tabular-nums ${
                statusFilter === tab.id ? 'bg-canvas/20 text-canvas' : 'bg-surfaceAlt text-muted'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-8 sm:p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surfaceAlt text-secondary">
            <Package className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <h2 className="text-base font-medium text-ink">
            {myOrders.length === 0 ? 'Bạn chưa có đơn hàng nào' : 'Không có đơn hàng trong mục này'}
          </h2>
          <p className="text-xs sm:text-sm text-secondary max-w-md mx-auto">
            {myOrders.length === 0
              ? 'Hãy khám phá đồ 2hand, dịch vụ HSSV hoặc sản phẩm DIY và trải nghiệm đặt mua có bảo vệ trung gian KnosPay.'
              : 'Thử chuyển sang thẻ"Tất cả"để xem toàn bộ lịch sử đơn hàng của bạn.'}
          </p>
          <div className="pt-1">
            {myOrders.length === 0 ? (
              <Link
                to="/"
                onClick={() => setWorkspaceMode('buyer')}
                className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas"
              >
                Khám phá ngay
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="inline-flex h-9 items-center rounded-lg bg-surfaceAlt px-4 text-xs font-medium text-ink"
              >
                Xem tất cả đơn
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((ord) => {
            const isEscrow = ord.paymentMode ==='knospay_escrow';
            const isHighlighted = highlightedOrderId === ord.id || highlightedOrderId === ord.orderCode;
            const reviewedIds = Array.isArray(ord.reviewedItemIds) ? ord.reviewedItemIds : [];
            const unreviewedItems = (ord.items || []).filter((it) => !reviewedIds.includes(it.id));
            const isBusy = busyOrderId === ord.id;
            const firstItem = ord.items?.[0];

            return (
              <article
                id={`order-card-${ord.id}`}
                key={ord.id}
                className={`rounded-2xl bg-surface p-4 sm:p-5 space-y-4 text-xs shadow-[var(--shadow-sm)] transition-colors ${
                  isHighlighted ? 'ring-2 ring-accent/20' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/orders/${encodeURIComponent(ord.id)}`}
                      className="font-mono text-sm font-medium tabular-nums text-ink hover:text-accent hover:underline"
                    >
                      #{ord.orderCode}
                    </Link>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        isEscrow
                          ? 'bg-positiveSoft text-positive'
                          : 'bg-surfaceAlt text-secondary'
                      }`}
                    >
                      {isEscrow && <ShieldCheck className="h-3 w-3" strokeWidth={1.7} />}
                      {isEscrow ? 'KnosPay Giữ tiền trung gian' :`Trực tiếp · ${ord.paymentMethod}`}
                    </span>
                    {ord.createdAt && (
                      <span className="font-mono text-[11px] text-muted">
                        {formatOrderTime(ord.createdAt)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {ord.status === 'awaiting_payment' && (
                      <PaymentCountdown
                        order={ord}
                        variant="pill"
                        onExpired={() => refreshAll().catch(() => {})}
                      />
                    )}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-200 ${
                        STATUS_BADGE_STYLES[ord.status] ||'bg-surfaceAlt text-ink'
                      }`}
                    >
                      {ord.status ==='completed'&& <SuccessCheck size={13} />}
                      <BlurTextSwap
                        text={STATUS_LABELS[ord.status] || ord.status}
                        swapKey={`${ord.id}-${ord.status}`}
                      />
                    </span>
                    <Link
                      to={`/orders/${encodeURIComponent(ord.id)}`}
                      className="inline-flex h-7 items-center rounded-md bg-surfaceAlt px-2 text-[11px] font-medium text-ink"
                    >
                      Chi tiết
                    </Link>
                    <button
                      type="button"
                      onClick={() => copyOrderLink(ord)}
                      title="Sao chép link đơn hàng"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-surfaceAlt text-secondary hover:text-ink"
                    >
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {(ord.items || []).map((item) => (
                    <div
                      key={`${ord.id}-${item.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl bg-surfaceAlt/50 p-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.image && (
                          <img
                            src={normalizeAssetUrl(item.image)}
                            alt={item.title}
                            className="h-12 w-12 shrink-0 rounded-lg object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <Link
                            to={`/listing/${item.id}`}
                            className="font-medium text-ink hover:text-accent truncate block"
                          >
                            {item.title}
                          </Link>
                          <div className="text-[11px] text-muted">
                            Shop: {item.sellerName} · SL: <span className="font-mono tabular-nums">x{item.qty}</span>
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 font-mono font-medium tabular-nums text-ink">
                        {(Number(item.price) * Number(item.qty || 1)).toLocaleString('vi-VN')}₫
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-secondary">
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {ord.pickupNote && (
                      <span>
                        Điểm hẹn: <span className="font-medium text-ink">{ord.pickupNote}</span>
                      </span>
                    )}
                    {ord.desiredDeadline && (
                      <span>
                        Hạn nhận: <span className="font-medium text-ink">{ord.desiredDeadline}</span>
                      </span>
                    )}
                    {ord.orderRequirement && (
                      <span>
                        Yêu cầu: <span className="font-medium text-ink">{ord.orderRequirement}</span>
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    {Number(ord.knosPayFee) > 0 && (
                      <span className="text-[11px] text-muted mr-2">
                        (Gồm phí KnosPay {Number(ord.knosPayFee).toLocaleString('vi-VN')}₫)
                      </span>
                    )}
                    <span>Tổng: </span>
                    <span className="font-mono text-sm font-medium tabular-nums text-accent">
                      {Number(ord.totalAmount).toLocaleString('vi-VN')}₫
                    </span>
                  </div>
                </div>

                <OrderTimeline ord={ord} />

                {ord.status ==='awaiting_payment'&& openQrOrderId === ord.id && ord.paymentPayload && (
                  <div className="rounded-xl bg-surfaceAlt/60 p-4 flex flex-col sm:flex-row items-center gap-4">
                    {(ord.paymentPayload.qrUrl || ['VietQR', 'MoMo', 'ZaloPay'].includes(ord.paymentPayload.provider)) && (() => {
                      const provider = ord.paymentPayload.provider || ord.paymentMethod || 'VietQR';
                      const isEscrowOrder = ord.paymentMode === 'knospay_escrow';
                      const transferContent = ord.paymentPayload.transferContent || `${isEscrowOrder ? 'KNOSPAY' : 'UNICO'} ${ord.orderCode}`;
                      const amt = Math.max(1000, Math.round(Number(ord.totalAmount) || 0));
                      const qrSrc =
                        ord.paymentPayload.qrUrl ||
                        `https://img.vietqr.io/image/MB-0123456789-compact2.png?amount=${amt}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(isEscrowOrder ? 'KNOSPAY ESCROW UNICO' : 'UNICO MARKETPLACE')}`;
                      const isDemoQr = Boolean(ord.paymentPayload.isDemo || ord.paymentPayload.unconfigured || !ord.paymentPayload.qrUrl);
                      const providerLogo = {
                        VietQR: { src: './partners/vietqr.svg', cls: 'h-3.5' },
                        MoMo: { src: './partners/momo.svg', cls: 'h-4 w-4 rounded-[3px]' },
                        ZaloPay: { src: './partners/zalopay.svg', cls: 'h-3.5' }
                      }[provider] || { src: './partners/vietqr.svg', cls: 'h-3.5' };
                      return (
                        <div className="flex flex-col items-center gap-1.5 rounded-lg bg-white p-2.5 shrink-0 text-[#14141A]">
                          <div className="flex items-center gap-1 text-[10px] font-medium text-[#4A4A5A]">
                            <img src={providerLogo.src} alt={provider} className={`${providerLogo.cls} object-contain`} />
                            <span>{provider}</span>
                          </div>
                          <img
                            src={qrSrc}
                            alt={`QR ${provider} ${ord.orderCode}`}
                            className="h-36 w-36 object-contain"
                          />
                          {isDemoQr && (
                            <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                              QR Demo · Không CK thật
                            </span>
                          )}
                        </div>
                      );
                    })()}
                    <div className="space-y-1.5 text-xs flex-1">
                      <div className="font-medium text-ink">
                        Thông tin thanh toán ({ord.paymentPayload.provider || ord.paymentMethod})
                      </div>
                      <PaymentCountdown order={ord} variant="banner" />
                      <div className="text-secondary">
                        Nội dung chuyển khoản:{' '}
                        <span className="font-mono font-medium text-ink">
                          {ord.paymentPayload.transferContent}
                        </span>
                      </div>
                      <div className="text-secondary">
                        Số tiền:{' '}
                        <span className="font-mono font-medium tabular-nums text-ink">
                          {Number(ord.totalAmount).toLocaleString('vi-VN')}₫
                        </span>
                      </div>
                      <p className="text-[11px] text-muted">
                        {ord.paymentMode === 'knospay_escrow'
                          ? 'Sau khi chuyển khoản, bấm nút xác nhận bên dưới để KnosPay chuyển sang trạng thái giữ tiền trung gian.'
                          : 'Sau khi chuyển khoản, bấm nút xác nhận bên dưới để ghi nhận đã thanh toán trực tiếp cho người bán.'}
                      </p>
                    </div>
                  </div>
                )}

                {ord.disputeReason && (
                  <div className="rounded-xl bg-warningSoft p-3.5 text-xs text-warning space-y-1">
                    <div className="flex items-center gap-1.5 font-medium">
                      <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                      <span>Lý do khiếu nại KnosPay:</span>
                    </div>
                    <p className="text-ink">{ord.disputeReason}</p>
                    {ord.status ==='disputed'&& (
                      <p className="text-[11px] text-secondary">
                        Tiền đang được KnosPay tạm giữ an toàn. Trọng tài KnosPay đang đối chiếu bằng chứng từ hai bên và sẽ phản hồi kết quả trong 24 giờ.
                      </p>
                    )}
                  </div>
                )}

                {ord.resolutionNote && (
                  <div className="rounded-xl bg-positiveSoft p-3.5 text-xs text-positive">
                    <span className="font-medium">Kết luận Trọng tài KnosPay:</span> {ord.resolutionNote}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {ord.status ==='awaiting_payment'&& (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => onConfirmPayment(ord, e)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-positive px-3.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
                        <span>
                          {isEscrow ? 'Xác nhận chuyển tiền vào KnosPay' : 'Xác nhận đã thanh toán'}
                        </span>
                      </button>
                      {ord.paymentPayload && (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenQrOrderId((prev) => (prev === ord.id ? '' : ord.id))
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surfaceAlt px-3 font-medium text-ink"
                        >
                          <QrCode className="h-4 w-4 text-secondary" strokeWidth={1.6} />
                          <span>{openQrOrderId === ord.id ? 'Ẩn mã QR' : 'Xem mã QR / CK'}</span>
                        </button>
                      )}
                    </>
                  )}

                  {['escrow_holding','paid','confirmed_pickup','delivered'].includes(ord.status) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={(e) =>
                        changeStatus(
                          ord.id,
                          'completed',
                          isEscrow
                            ?`Đã xác nhận nhận hàng và giải ngân KnosPay cho đơn #${ord.orderCode}`
                            :`Đã hoàn tất đơn #${ord.orderCode}`,
                          {},
                          e.currentTarget
                        )
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
                    >
                      <PackageCheck className="h-4 w-4" strokeWidth={1.6} />
                      <span>
                        {isEscrow ? 'Đã nhận hàng & giải ngân KnosPay' : 'Xác nhận đã nhận & hoàn tất'}
                      </span>
                    </button>
                  )}

                  {isEscrow && ['escrow_holding','delivered'].includes(ord.status) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        setDisputeForm((prev) =>
                          prev.orderId === ord.id
                            ? { orderId: '', reason: ''}
                            : { orderId: ord.id, reason: ''}
                        )
                      }
                      className="inline-flex h-9 items-center rounded-lg bg-warningSoft px-3 font-medium text-warning disabled:opacity-50"
                    >
                      Gửi khiếu nại / Giữ tiền
                    </button>
                  )}

                  {(ord.status ==='awaiting_payment'||
                    (!isEscrow && ord.status ==='confirmed_pickup')) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        changeStatus(
                          ord.id,
                          'cancelled',
                          `Đã hủy đơn #${ord.orderCode} và khôi phục tồn kho`
                        )
                      }
                      className="inline-flex h-9 items-center rounded-lg bg-surface px-3 font-medium text-secondary hover:text-danger disabled:opacity-50"
                    >
                      Hủy đơn
                    </button>
                  )}

                  {firstItem?.id && (
                    <Link
                      to={`/messages?listingId=${encodeURIComponent(firstItem.id)}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surfaceAlt px-3 font-medium text-ink"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-secondary" strokeWidth={1.6} />
                      <span>Nhắn người bán</span>
                    </Link>
                  )}

                  {ord.status ==='completed'&& unreviewedItems.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {unreviewedItems.map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() =>
                            setReviewForm({
                              orderId: ord.id,
                              listingId: it.id,
                              listingTitle: it.title,
                              rating: 5,
                              comment: ''
                            })
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surface px-3 font-medium text-ink"
                        >
                          <Star className="h-3.5 w-3.5 text-warning" strokeWidth={1.6} />
                          <span>
                            {unreviewedItems.length > 1
                              ?`Đánh giá: ${it.title.slice(0, 22)}`
                              : 'Viết đánh giá'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {disputeForm.orderId === ord.id && (
                  <ShakeContainer shakeKey={disputeShakeKey}>
                    <form
                      noValidate
                      onSubmit={(e) => submitDispute(e, ord)}
                      className="rounded-xl bg-surfaceAlt/60 p-3.5 space-y-2.5"
                    >
                      <div className="font-medium text-warning">
                        Nhập lý do yêu cầu KnosPay đóng băng tiền và đối chiếu
                      </div>
                      <input
                        value={disputeForm.reason}
                        onChange={(e) => setDisputeForm({ ...disputeForm, reason: e.target.value })}
                        placeholder="VD: Sản phẩm bị thiếu phụ kiện hoặc file slide chưa đúng dàn ý"
                        className="h-9 w-full rounded-lg bg-surface px-3 text-xs text-ink placeholder:text-muted"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDisputeForm({ orderId: '', reason: ''})}
                          className="h-8 rounded-lg px-3 text-xs text-muted hover:text-ink"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="h-8 rounded-lg bg-warning px-3.5 text-xs font-medium text-white hover:opacity-90"
                        >
                          Gửi khiếu nại
                        </button>
                      </div>
                    </form>
                  </ShakeContainer>
                )}

                {reviewForm.orderId === ord.id && (
                  <ShakeContainer shakeKey={reviewShakeKey}>
                    <form
                      noValidate
                      onSubmit={submitReview}
                      className="rounded-xl bg-surfaceAlt/60 p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-ink truncate">
                          Đánh giá: {reviewForm.listingTitle}
                        </span>
                        <select
                          value={reviewForm.rating}
                          onChange={(e) =>
                            setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                          }
                          className="h-8 shrink-0 rounded-lg bg-surface px-2.5 text-xs text-ink"
                        >
                          <option value={5}>5 sao - Tuyệt vời</option>
                          <option value={4}>4 sao - Tốt</option>
                          <option value={3}>3 sao - Ổn</option>
                          <option value={2}>2 sao - Cần cải thiện</option>
                          <option value={1}>1 sao - Chưa đạt</option>
                        </select>
                      </div>
                      <input
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                        placeholder="Nhận xét về chất lượng sản phẩm, dịch vụ, giao đúng hẹn..."
                        className="h-9 w-full rounded-lg bg-surface px-3 text-xs text-ink placeholder:text-muted"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setReviewForm({
                              orderId: '',
                              listingId: '',
                              listingTitle: '',
                              rating: 5,
                              comment: ''
                            })
                          }
                          className="h-8 rounded-lg px-3 text-xs text-muted hover:text-ink"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="h-8 rounded-lg bg-accent px-3.5 text-xs font-medium text-white dark:bg-ink dark:text-canvas"
                        >
                          Gửi đánh giá
                        </button>
                      </div>
                    </form>
                  </ShakeContainer>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
