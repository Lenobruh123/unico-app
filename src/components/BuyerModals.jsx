import { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  MessageSquare,
  Star,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  PackageCheck,
  X
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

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
  awaiting_payment: 'bg-surfaceAlt text-secondary border-borderSubtle',
  confirmed_pickup: 'bg-surfaceAlt text-ink border-borderStrong',
  escrow_holding: 'bg-positiveSoft text-positive border-positive/25',
  paid: 'bg-surfaceAlt text-ink border-borderStrong',
  delivered: 'bg-accentSoft text-accent border-accent/25',
  completed: 'bg-positiveSoft text-positive border-positive/25',
  disputed: 'bg-warningSoft text-warning border-warning/30',
  cancelled: 'bg-dangerSoft text-danger border-danger/25'
};

function formatOrderTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

function DetailSpecs({ item }) {
  const d = item.details || {};
  if (item.type === 'service') {
    return (
      <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 text-xs space-y-1.5">
        <div className="font-medium text-ink">Thông tin riêng · Dịch vụ HSSV</div>
        <div className="text-secondary">Thời gian bàn giao: <span className="text-ink font-medium">{d.turnaround || item.condition}</span></div>
        <div className="text-secondary">Chỉnh sửa / hỗ trợ: <span className="text-ink font-medium">{d.revisions || 'Hỗ trợ chỉnh sửa theo thỏa thuận'}</span></div>
        <div className="text-secondary">Hình thức giao: <span className="text-ink font-medium">{d.deliveryFormat || item.location}</span></div>
      </div>
    );
  }
  if (item.type === 'diy') {
    return (
      <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 text-xs space-y-1.5">
        <div className="font-medium text-ink">Thông tin riêng · Góc DIY thủ công</div>
        <div className="text-secondary">Thời gian làm: <span className="text-ink font-medium">{d.leadTime || item.condition}</span></div>
        <div className="text-secondary">Tùy chỉnh theo yêu cầu: <span className="text-ink font-medium">{d.customizable || 'Có nhận đặt theo mẫu'}</span></div>
        <div className="text-secondary">Chất liệu: <span className="text-ink font-medium">{d.material || 'Thủ công HSSV'}</span></div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 text-xs space-y-1.5">
      <div className="font-medium text-ink">Thông tin riêng · Đồ 2hand HSSV</div>
      <div className="text-secondary">Tình trạng: <span className="text-ink font-medium">{item.condition}</span></div>
      <div className="text-secondary">Mức độ đã dùng: <span className="text-ink font-medium">{d.usageDuration || 'Đã qua sử dụng'}</span></div>
      <div className="text-secondary">Cam kết và kiểm tra: <span className="text-ink font-medium">{d.warrantyNote || 'Kiểm tra khi nhận hàng'}</span></div>
    </div>
  );
}

export function ListingDetailModal({ item, onClose, onOpenChat, onNotify }) {
  const { isMobile, addToCart, reviews } = useStore();
  const itemReviews = useMemo(
    () => (item ? reviews.filter((r) => r.listingId === item.id) : []),
    [reviews, item]
  );

  if (!item) return null;
  const remainingStock = typeof item.stock === 'number' ? item.stock : 1;
  const isSoldOut2hand = item.type === '2hand' && remainingStock <= 0;

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-center bg-black/55 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full overflow-y-auto border border-borderSubtle bg-surface shadow-[var(--shadow-float)] space-y-4 ${
          isMobile
            ? 'animate-sheet-up max-h-[92dvh] rounded-t-2xl border-b-0 px-4 pt-2 pb-safe'
            : 'max-h-[90vh] max-w-xl rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-borderStrong" aria-hidden="true" />
        )}
        <div className="flex items-center justify-between text-xs font-medium text-muted border-b border-borderSubtle pb-3">
          <span>Chi tiết tin đăng · {item.category}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded-md text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <img
          src={item.image}
          alt={item.title}
          className="h-56 w-full rounded-xl object-cover border border-borderSubtle"
        />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-ink">{item.sellerName}</span>
            <span className="text-muted">· {item.school}</span>
            {item.verifiedSeller && (
              <span className="inline-flex items-center gap-1 rounded-md border border-positive/25 bg-positiveSoft px-2 py-0.5 text-[11px] font-medium text-positive">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                HSSV đã xác thực
              </span>
            )}
          </div>
          <h2 className="text-lg font-medium text-ink leading-snug">{item.title}</h2>
          <p className="text-xs text-secondary">
            Điểm giao / bàn giao: <span className="font-medium text-ink">{item.location}</span>
          </p>
          <p className="text-sm text-secondary leading-relaxed pt-1">{item.description}</p>
        </div>

        <DetailSpecs item={item} />

        <div className="rounded-xl border border-positive/25 bg-positiveSoft p-4 text-xs space-y-1.5">
          <div className="font-medium text-positive">Lựa chọn bảo vệ giao dịch khi thanh toán</div>
          <div className="text-secondary">
            <span className="font-medium text-ink">KnosPay (Giữ tiền trung gian):</span> UniCo giữ tiền an toàn tới khi bạn xác nhận đã nhận hàng, file hoặc ảnh đạt yêu cầu mới giải ngân cho người bán.
          </div>
          <div className="text-secondary">
            <span className="font-medium text-ink">Chuyển trực tiếp / Campus COD:</span> Giao dịch nhanh trực tiếp hoặc hẹn gặp tại cổng trường, KTX.
          </div>
        </div>

        <div className="space-y-2 border-t border-borderSubtle pt-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink">
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-4 w-4 text-warning" strokeWidth={1.5} />
              Đánh giá từ cộng đồng HSSV{' '}
              <span className="font-mono tabular-nums text-muted">({itemReviews.length})</span>
            </span>
            {item.avgRating > 0 && (
              <span className="font-mono tabular-nums text-secondary">{item.avgRating} / 5.0</span>
            )}
          </div>
          {itemReviews.length === 0 ? (
            <p className="text-xs text-muted">Chưa có đánh giá nào cho tin này</p>
          ) : (
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {itemReviews.map((r) => (
                <div key={r.id} className="rounded-lg border border-borderSubtle bg-surfaceAlt/60 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {r.reviewerName} <span className="font-normal text-muted">({r.reviewerSchool})</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-warning">
                      <Star className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {r.rating}/5
                    </span>
                  </div>
                  <p className="text-secondary">{r.comment}</p>
                  {r.usedKnosPay && (
                    <span className="inline-block rounded-md border border-positive/25 bg-positiveSoft px-2 py-0.5 text-[11px] font-medium text-positive">
                      Đã xác thực qua KnosPay
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-borderSubtle">
          <div className="space-y-0.5">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-xl font-medium tabular-nums text-ink">
                {Number(item.price).toLocaleString('vi-VN')}₫
              </span>
              {Number(item.oldPrice) > Number(item.price) && (
                <span className="font-mono text-xs tabular-nums line-through text-muted">
                  {Number(item.oldPrice).toLocaleString('vi-VN')}₫
                </span>
              )}
            </div>
            <div className="font-mono text-xs tabular-nums text-muted">
              {remainingStock > 0 ? `Còn ${remainingStock} sản phẩm` : 'Hết hàng'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenChat(item);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surfaceAlt px-3.5 text-xs font-medium text-ink hover:border-borderStrong transition-colors duration-150 ease-unslop"
            >
              <MessageSquare className="h-4 w-4 text-secondary" strokeWidth={1.5} />
              Chat nhanh
            </button>
            <button
              type="button"
              disabled={isSoldOut2hand}
              onClick={() => {
                const res = addToCart(item, 1);
                if (res?.ok) onClose();
                onNotify(res?.message || 'Đã thêm vào giỏ hàng');
              }}
              className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas dark:hover:bg-ink/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 ease-unslop"
            >
              {isSoldOut2hand ? 'Đã có người đặt' : 'Thêm vào giỏ'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function QuickChatModal({ listing, onClose, onNotify }) {
  const { isMobile, messages, handleSendMessage, user } = useStore();
  const [text, setText] = useState('');
  const [senderRole, setSenderRole] = useState('buyer');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!listing) return;
    setSenderRole(user?.id && listing.sellerId === user.id ? 'seller' : 'buyer');
    setText('');
  }, [listing, user]);

  const thread = useMemo(
    () => (listing ? messages.filter((m) => m.listingId === listing.id) : []),
    [messages, listing]
  );

  if (!listing) return null;

  async function onSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await handleSendMessage({
        listingId: listing.id,
        listingTitle: listing.title,
        senderRole,
        text: text.trim()
      });
      setText('');
      onNotify('Đã gửi tin nhắn');
    } catch (err) {
      onNotify(err.message || 'Lỗi gửi tin nhắn');
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-black/55 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full overflow-y-auto border border-borderSubtle bg-surface shadow-[var(--shadow-float)] space-y-4 ${
          isMobile
            ? 'animate-sheet-up max-h-[90dvh] rounded-t-2xl border-b-0 px-4 pt-2 pb-safe'
            : 'max-w-md rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-borderStrong" aria-hidden="true" />
        )}
        <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
          <div className="min-w-0 pr-2">
            <h2 className="text-sm font-medium text-ink truncate">Chat trao đổi · {listing.sellerName}</h2>
            <p className="text-xs text-muted truncate">{listing.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="max-h-60 overflow-y-auto space-y-2 rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3">
          {thread.length === 0 ? (
            <p className="text-xs text-muted text-center py-6">
              Chưa có tin nhắn. Hỏi về deadline, mẫu DIY hoặc điểm hẹn tại trường
            </p>
          ) : (
            thread.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg p-3 text-xs space-y-1 ${
                  m.senderRole === 'seller'
                    ? 'bg-surface border border-borderSubtle text-ink'
                    : 'bg-accentSoft text-ink ml-4'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                  <span>{m.senderName}</span>
                  <span>{m.senderRole === 'seller' ? 'Người bán' : 'Người mua'}</span>
                </div>
                <p className="leading-relaxed">{m.text}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={onSubmit} className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Gửi với vai trò</span>
            <select
              value={senderRole}
              onChange={(e) => setSenderRole(e.target.value)}
              className="h-7 rounded-md border border-borderSubtle bg-surfaceAlt px-2 text-xs text-ink"
            >
              <option value="buyer">Người mua ({user?.name || 'Khách'})</option>
              <option value="seller">Người bán ({listing.sellerName})</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Nhập tin nhắn (VD: Hẹn giao cổng trường 17h)"
              className="h-9 flex-1 rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-xs text-ink placeholder:text-muted"
            />
            <button
              type="submit"
              disabled={sending}
              className="h-9 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-60"
            >
              Gửi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CartCheckoutModal({ open, onClose, onOpenAuth, onOpenOrders, onNotify }) {
  const {
    isMobile,
    allListings,
    cart,
    cartTotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    user,
    unverifiedOrderLimit,
    knosPayFeeRate,
    handleCheckoutOrder,
    handleConfirmPayment
  } = useStore();

  const [paymentMode, setPaymentMode] = useState('knospay_escrow');
  const [paymentMethod, setPaymentMethod] = useState('VietQR');
  const [pickupNote, setPickupNote] = useState('Giao tại cổng trường / KTX (0đ ship)');
  const [orderRequirement, setOrderRequirement] = useState('');
  const [desiredDeadline, setDesiredDeadline] = useState('');
  const [lastOrder, setLastOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const overLimit = !user?.verified && cartTotal > unverifiedOrderLimit;
  const knosPayFee =
    paymentMode === 'knospay_escrow' && cartTotal > 0
      ? Math.max(2000, Math.round((cartTotal * knosPayFeeRate) / 1000) * 1000)
      : 0;
  const estimatedTotal = cartTotal + knosPayFee;

  useEffect(() => {
    if (paymentMode === 'knospay_escrow' && paymentMethod === 'Campus COD') {
      setPaymentMethod('VietQR');
    }
  }, [paymentMode, paymentMethod]);

  useEffect(() => {
    if (!open || cart.length > 0) {
      setLastOrder(null);
    }
  }, [open, cart.length]);

  if (!open) return null;

  async function onCreateOrder(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ord = await handleCheckoutOrder({
        paymentMode,
        paymentMethod,
        pickupNote,
        orderRequirement,
        desiredDeadline
      });
      setLastOrder(ord);
      onNotify(
        ord.paymentMode === 'knospay_escrow'
          ? `Đã tạo đơn #${ord.orderCode} bảo vệ bởi KnosPay`
          : `Đã tạo đơn #${ord.orderCode} thanh toán trực tiếp`
      );
    } catch (err) {
      onNotify(err.message || 'Không thể tạo đơn hàng');
    } finally {
      setSubmitting(false);
    }
  }

  async function onSimulatePaid() {
    if (!lastOrder?.id) return;
    setSubmitting(true);
    try {
      const updated = await handleConfirmPayment(lastOrder.id);
      setLastOrder(updated);
      onNotify(
        updated.paymentMode === 'knospay_escrow'
          ? `KnosPay đã ghi nhận giữ tiền cho đơn #${updated.orderCode}`
          : `Đơn #${updated.orderCode} đã xác nhận thanh toán trực tiếp`
      );
    } catch (err) {
      onNotify(err.message || 'Lỗi xác nhận thanh toán');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-center bg-black/55 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full overflow-y-auto border border-borderSubtle bg-surface shadow-[var(--shadow-float)] space-y-4 ${
          isMobile
            ? 'animate-sheet-up max-h-[92dvh] rounded-t-2xl border-b-0 px-4 pt-2 pb-safe'
            : 'max-h-[90vh] max-w-lg rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-borderStrong" aria-hidden="true" />
        )}
        <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
          <h2 className="text-base font-medium text-ink">Giỏ hàng và thanh toán UniCo</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {!user?.verified && (
          <div className="rounded-xl border border-warning/30 bg-warningSoft p-3.5 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-medium text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>
                Tài khoản chưa xác thực HSSV: chỉ mua đơn <span className="font-mono tabular-nums">&le; {unverifiedOrderLimit.toLocaleString('vi-VN')}₫</span>
              </span>
            </div>
            <p className="text-secondary">Để mua đơn giá trị cao hơn hoặc mở khóa đăng bán, hãy xác thực email .edu/.edu.vn hoặc thẻ HSSV.</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="inline-flex h-8 items-center rounded-lg bg-warning px-3 text-xs font-medium text-white hover:opacity-90"
            >
              Xác thực HSSV ngay
            </button>
          </div>
        )}

        {cart.length > 0 ? (
          <form onSubmit={onCreateOrder} className="space-y-4">
            <div className="divide-y divide-borderSubtle rounded-xl border border-borderSubtle bg-surfaceAlt/60 px-3">
              {cart.map((item) => {
                const liveItem = allListings.find((l) => l.id === item.id);
                const maxStock =
                  item.type === '2hand'
                    ? (typeof liveItem?.stock === 'number' ? liveItem.stock : (typeof item.stock === 'number' ? item.stock : 1))
                    : null;
                const reachedMax = maxStock !== null && item.qty >= maxStock;
                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-medium text-ink truncate">{item.title}</div>
                      <div className="text-secondary flex items-center gap-1.5">
                        <span className="font-mono tabular-nums">{Number(item.price).toLocaleString('vi-VN')}₫</span>
                        <span>·</span>
                        <span>{item.school}</span>
                        {maxStock !== null && (
                          <span className="font-mono text-[11px] tabular-nums text-muted">(Tồn: {maxStock})</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, -1)}
                        aria-label="Giảm số lượng"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderSubtle bg-surface text-ink hover:border-borderStrong"
                      >
                        <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                      <span className="w-6 text-center font-mono font-medium tabular-nums text-ink">{item.qty}</span>
                      <button
                        type="button"
                        disabled={reachedMax}
                        onClick={() => updateCartQty(item.id, 1)}
                        aria-label="Tăng số lượng"
                        title={reachedMax ? `Chỉ còn tối đa ${maxStock} sản phẩm` : 'Tăng số lượng'}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderSubtle bg-surface text-ink hover:border-borderStrong disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label="Xóa món"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-dangerSoft hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-ink">1. Cơ chế bảo vệ thanh toán</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMode('knospay_escrow')}
                  className={`rounded-xl border p-3 text-left text-xs transition-colors duration-150 ease-unslop ${
                    paymentMode === 'knospay_escrow'
                      ? 'border-positive bg-positiveSoft'
                      : 'border-borderSubtle bg-surfaceAlt/60 hover:border-borderStrong'
                  }`}
                >
                  <div className="font-medium text-positive">KnosPay · Giữ tiền trung gian</div>
                  <p className="mt-1 text-[11px] text-secondary leading-relaxed">
                    Giữ tiền tới khi bạn xác nhận đã nhận đạt yêu cầu (phí {Math.round(knosPayFeeRate * 100)}%). An toàn cho Dịch vụ, DIY và đồ giá trị cao.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('direct')}
                  className={`rounded-xl border p-3 text-left text-xs transition-colors duration-150 ease-unslop ${
                    paymentMode === 'direct'
                      ? 'border-borderStrong bg-surfaceAlt'
                      : 'border-borderSubtle bg-surfaceAlt/60 hover:border-borderStrong'
                  }`}
                >
                  <div className="font-medium text-ink">Thanh toán trực tiếp</div>
                  <p className="mt-1 text-[11px] text-secondary leading-relaxed">
                    Chuyển khoản thẳng cho người bán hoặc Campus COD tại trường (0đ phí trung gian).
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-ink">2. Kênh thanh toán</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {['VietQR', 'MoMo', 'ZaloPay', ...(paymentMode === 'direct' ? ['Campus COD'] : [])].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`h-9 rounded-lg border px-2 font-medium transition-colors duration-150 ease-unslop ${
                      paymentMethod === m
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-borderSubtle bg-surfaceAlt/60 text-ink hover:border-borderStrong'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-secondary mb-1">Điểm hẹn giao / nhận tại trường</label>
                <input
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                  className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink"
                />
              </div>
              <div>
                <label className="block font-medium text-secondary mb-1">Hạn cần nhận / deadline</label>
                <input
                  value={desiredDeadline}
                  onChange={(e) => setDesiredDeadline(e.target.value)}
                  placeholder="VD: Chiều thứ 6 / 17h30 cổng trường"
                  className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-medium text-secondary mb-1">Yêu cầu riêng cho người bán (nếu có)</label>
              <input
                value={orderRequirement}
                onChange={(e) => setOrderRequirement(e.target.value)}
                placeholder="VD: Hoa len phối trắng-vàng, slide 15 trang"
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>

            <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 text-xs space-y-1.5">
              <div className="flex justify-between text-secondary">
                <span>Tạm tính</span>
                <span className="font-mono tabular-nums">{cartTotal.toLocaleString('vi-VN')}₫</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>{paymentMode === 'knospay_escrow' ? 'Phí bảo vệ KnosPay' : 'Phí trung gian'}</span>
                <span className="font-mono tabular-nums">{knosPayFee.toLocaleString('vi-VN')}₫</span>
              </div>
              <div className="flex justify-between font-medium text-sm text-ink pt-2 border-t border-borderSubtle">
                <span>Tổng thanh toán</span>
                <span className="font-mono tabular-nums text-accent">{estimatedTotal.toLocaleString('vi-VN')}₫</span>
              </div>
            </div>

            {overLimit && (
              <p className="text-xs font-medium text-danger">
                Đơn hàng vượt hạn mức <span className="font-mono tabular-nums">{unverifiedOrderLimit.toLocaleString('vi-VN')}₫</span> của tài khoản chưa xác thực
              </p>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="h-9 rounded-lg border border-borderSubtle px-3 text-xs font-medium text-secondary hover:text-ink"
              >
                Xóa giỏ
              </button>
              <button
                type="submit"
                disabled={submitting || overLimit}
                className="h-9 flex-1 rounded-lg bg-accent font-medium text-xs text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
              >
                {submitting ? 'Đang tạo đơn' : `Đặt hàng (${estimatedTotal.toLocaleString('vi-VN')}₫)`}
              </button>
            </div>
          </form>
        ) : (
          !lastOrder && (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-muted">Giỏ hàng đang trống</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOrders();
                }}
                className="inline-flex h-9 items-center rounded-lg border border-borderSubtle bg-surfaceAlt px-4 text-xs font-medium text-ink hover:border-borderStrong"
              >
                Xem đơn hàng của tôi
              </button>
            </div>
          )
        )}

        {lastOrder && (
          <div className="rounded-xl border border-positive/30 bg-positiveSoft p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between font-medium text-ink">
              <span className="font-mono tabular-nums">Đơn mới tạo: #{lastOrder.orderCode}</span>
              <span className="text-positive">{STATUS_LABELS[lastOrder.status] || lastOrder.status}</span>
            </div>
            <div className="text-secondary">
              Cơ chế: <span className="font-medium text-ink">{lastOrder.paymentMode === 'knospay_escrow' ? 'KnosPay Giữ tiền trung gian' : 'Thanh toán trực tiếp'}</span> · Kênh: <span className="font-medium text-ink">{lastOrder.paymentMethod}</span> · Tổng:{' '}
              <span className="font-mono font-medium tabular-nums text-ink">{Number(lastOrder.totalAmount).toLocaleString('vi-VN')}₫</span>
            </div>
            {lastOrder.paymentPayload?.qrUrl && (
              <div className="flex flex-col items-center gap-2 rounded-lg bg-white p-3 text-[#1F1B16]">
                <img src={lastOrder.paymentPayload.qrUrl} alt={`QR ${lastOrder.orderCode}`} className="h-44 w-44 object-contain" />
                <span className="font-mono text-[11px] font-medium">Nội dung CK: {lastOrder.paymentPayload.transferContent}</span>
              </div>
            )}
            {lastOrder.paymentPayload?.deeplinkHint && (
              <div className="rounded-lg border border-borderSubtle bg-surface p-2.5 text-xs text-secondary">
                Mô phỏng {lastOrder.paymentPayload.provider} · Nội dung: <span className="font-mono font-medium text-ink">{lastOrder.paymentPayload.transferContent}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {(lastOrder.status === 'awaiting_payment' || lastOrder.status === 'confirmed_pickup') && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onSimulatePaid}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-positive px-3.5 font-medium text-white hover:opacity-90"
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                  {lastOrder.paymentMode === 'knospay_escrow' ? 'Giả lập chuyển tiền vào KnosPay' : 'Xác nhận đã thanh toán'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOrders();
                }}
                className="inline-flex h-9 items-center rounded-lg border border-borderSubtle bg-surface px-3.5 font-medium text-ink hover:border-borderStrong"
              >
                Theo dõi đơn và đánh giá
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function BuyerOrdersModal({ open, onClose, onNotify }) {
  const { isMobile, orders, user, handleUpdateOrderStatus, handleCreateReview } = useStore();
  const [reviewForm, setReviewForm] = useState({ orderId: '', listingId: '', listingTitle: '', rating: 5, comment: '' });
  const [disputeForm, setDisputeForm] = useState({ orderId: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);

  const currentBuyerId = user?.id || 'guest';
  const myOrders = useMemo(
    () =>
      orders.filter((ord) => {
        const ordBuyerId = ord.buyerId || 'guest';
        return ordBuyerId === currentBuyerId;
      }),
    [orders, currentBuyerId]
  );

  if (!open) return null;

  async function changeStatus(orderId, nextStatus, label, opts = {}) {
    setSubmitting(true);
    try {
      await handleUpdateOrderStatus(orderId, nextStatus, { actorRole: 'buyer', ...opts });
      onNotify(label);
    } catch (err) {
      onNotify(err.message || 'Lỗi cập nhật đơn hàng');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitDispute(e, ord) {
    e.preventDefault();
    const reason = disputeForm.reason.trim();
    if (!reason) {
      onNotify('Vui lòng mô tả lý do để KnosPay đối chiếu');
      return;
    }
    await changeStatus(
      ord.id,
      'disputed',
      `KnosPay đã đóng băng tiền và tiếp nhận khiếu nại đơn #${ord.orderCode}`,
      { disputeReason: reason }
    );
    setDisputeForm({ orderId: '', reason: '' });
  }

  async function submitReview(e) {
    e.preventDefault();
    if (!reviewForm.comment.trim()) return;
    setSubmitting(true);
    try {
      await handleCreateReview({
        orderId: reviewForm.orderId,
        listingId: reviewForm.listingId,
        rating: reviewForm.rating,
        comment: reviewForm.comment
      });
      setReviewForm({ orderId: '', listingId: '', listingTitle: '', rating: 5, comment: '' });
      onNotify('Đã gửi đánh giá cho người bán');
    } catch (err) {
      onNotify(err.message || 'Lỗi gửi đánh giá');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-center bg-black/55 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full overflow-y-auto border border-borderSubtle bg-surface shadow-[var(--shadow-float)] space-y-4 ${
          isMobile
            ? 'animate-sheet-up max-h-[92dvh] rounded-t-2xl border-b-0 px-4 pt-2 pb-safe'
            : 'max-h-[90vh] max-w-2xl rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-borderStrong" aria-hidden="true" />
        )}
        <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
          <div>
            <h2 className="text-base font-medium text-ink">
              Đơn hàng của tôi và giải ngân KnosPay{' '}
              <span className="font-mono text-xs tabular-nums text-muted ml-1">({myOrders.length})</span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Tài khoản đang xem: <span className="font-medium text-ink">{user ? `${user.name} (${user.school})` : 'Khách chưa xác thực'}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {myOrders.length === 0 ? (
          <p className="text-xs text-muted py-8 text-center">
            Tài khoản này chưa có đơn hàng nào. Hãy thêm sản phẩm hoặc dịch vụ vào giỏ để đặt thử
          </p>
        ) : (
          <div className="space-y-3">
            {myOrders.map((ord) => {
              const isEscrow = ord.paymentMode === 'knospay_escrow';
              const reviewedIds = Array.isArray(ord.reviewedItemIds) ? ord.reviewedItemIds : [];
              const unreviewedItems = (ord.items || []).filter((it) => !reviewedIds.includes(it.id));
              return (
                <div key={ord.id} className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-ink">
                      <span className="font-mono tabular-nums">#{ord.orderCode}</span> ·{' '}
                      <span className={isEscrow ? 'text-positive' : 'text-secondary'}>
                        {isEscrow ? 'KnosPay Giữ tiền trung gian' : 'Thanh toán trực tiếp'}
                      </span>
                    </div>
                    <span className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE_STYLES[ord.status] || 'bg-surface text-ink border-borderSubtle'}`}>
                      {STATUS_LABELS[ord.status] || ord.status}
                    </span>
                  </div>

                  <div className="text-secondary">
                    Món đặt:{' '}
                    <span className="text-ink font-medium">
                      {ord.items?.map((i) => `${i.title} (x${i.qty})`).join(', ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-secondary">
                    <span>
                      Tổng: <span className="font-mono font-medium tabular-nums text-ink">{Number(ord.totalAmount).toLocaleString('vi-VN')}₫</span>
                    </span>
                    {ord.pickupNote && <span>· Điểm hẹn: <span className="font-medium text-ink">{ord.pickupNote}</span></span>}
                    {ord.desiredDeadline && <span>· Hạn: <span className="font-medium text-ink">{ord.desiredDeadline}</span></span>}
                  </div>

                  {Array.isArray(ord.statusHistory) && ord.statusHistory.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                      {ord.statusHistory.map((step, idx) => (
                        <span key={`${step.status}-${idx}`} className="inline-flex items-center gap-1 rounded-md bg-surface px-2 py-0.5 border border-borderSubtle">
                          <span className="font-medium text-ink">{STATUS_LABELS[step.status] || step.status}</span>
                          <span className="font-mono tabular-nums">· {formatOrderTime(step.at)}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {ord.disputeReason && (
                    <div className="rounded-lg border border-warning/30 bg-warningSoft p-3 text-xs text-warning">
                      <span className="font-medium">Lý do yêu cầu KnosPay giữ tiền:</span> {ord.disputeReason}
                      {ord.status === 'disputed' && (
                        <div className="mt-1 text-secondary">
                          Trọng tài KnosPay đang đối chiếu (có thể sang Kênh bán để mô phỏng bước phân xử).
                        </div>
                      )}
                    </div>
                  )}

                  {ord.resolutionNote && (
                    <div className="rounded-lg border border-positive/30 bg-positiveSoft p-3 text-xs text-positive">
                      <span className="font-medium">Kết luận Trọng tài KnosPay:</span> {ord.resolutionNote}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {ord.status === 'awaiting_payment' && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          changeStatus(
                            ord.id,
                            isEscrow ? 'escrow_holding' : 'paid',
                            `Đã xác nhận thanh toán đơn #${ord.orderCode}`
                          )
                        }
                        className="h-8 rounded-lg bg-positive px-3 font-medium text-white hover:opacity-90"
                      >
                        {isEscrow ? 'Giả lập chuyển tiền vào KnosPay' : 'Xác nhận đã chuyển khoản'}
                      </button>
                    )}

                    {(ord.status === 'escrow_holding' || ord.status === 'paid' || ord.status === 'confirmed_pickup' || ord.status === 'delivered') && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          changeStatus(
                            ord.id,
                            'completed',
                            isEscrow
                              ? `Đã xác nhận nhận hàng và giải ngân KnosPay cho đơn #${ord.orderCode}`
                              : `Đã hoàn tất đơn #${ord.orderCode}`
                          )
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas"
                      >
                        <PackageCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {isEscrow ? 'Đã nhận hàng và giải ngân KnosPay' : 'Xác nhận đã nhận và hoàn tất'}
                      </button>
                    )}

                    {isEscrow && (ord.status === 'escrow_holding' || ord.status === 'delivered') && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          setDisputeForm((prev) =>
                            prev.orderId === ord.id ? { orderId: '', reason: '' } : { orderId: ord.id, reason: '' }
                          )
                        }
                        className="h-8 rounded-lg border border-warning/40 bg-warningSoft px-3 font-medium text-warning disabled:opacity-50"
                      >
                        Yêu cầu KnosPay giữ và kiểm tra
                      </button>
                    )}

                    {(ord.status === 'awaiting_payment' || (!isEscrow && ord.status === 'confirmed_pickup')) && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          changeStatus(ord.id, 'cancelled', `Đã hủy đơn #${ord.orderCode} và khôi phục tồn kho`)
                        }
                        className="h-8 rounded-lg border border-borderSubtle bg-surface px-3 font-medium text-secondary hover:text-danger disabled:opacity-50"
                      >
                        Hủy đơn
                      </button>
                    )}

                    {ord.status === 'completed' && unreviewedItems.length > 0 && (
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
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 font-medium text-ink hover:border-borderStrong"
                          >
                            <Star className="h-3.5 w-3.5 text-warning" strokeWidth={1.5} />
                            {unreviewedItems.length > 1 ? `Đánh giá: ${it.title.slice(0, 22)}` : 'Đánh giá sao'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {disputeForm.orderId === ord.id && (
                    <form
                      onSubmit={(e) => submitDispute(e, ord)}
                      className="mt-2 rounded-lg border border-warning/30 bg-surface p-3 space-y-2"
                    >
                      <div className="font-medium text-warning">
                        Nhập lý do yêu cầu KnosPay đóng băng và đối chiếu
                      </div>
                      <input
                        required
                        value={disputeForm.reason}
                        onChange={(e) => setDisputeForm({ ...disputeForm, reason: e.target.value })}
                        placeholder="VD: Sản phẩm bị thiếu phụ kiện hoặc file slide chưa đúng dàn ý"
                        className="h-8 w-full rounded-md border border-borderSubtle bg-surfaceAlt px-3 text-xs text-ink placeholder:text-muted"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDisputeForm({ orderId: '', reason: '' })}
                          className="h-7 rounded-md px-2.5 text-xs text-muted hover:text-ink"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="h-7 rounded-md bg-warning px-3 text-xs font-medium text-white hover:opacity-90"
                        >
                          Gửi yêu cầu giữ tiền
                        </button>
                      </div>
                    </form>
                  )}

                  {reviewForm.orderId === ord.id && (
                    <form onSubmit={submitReview} className="mt-2 rounded-lg border border-borderSubtle bg-surface p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-ink truncate">Đánh giá: {reviewForm.listingTitle}</span>
                        <select
                          value={reviewForm.rating}
                          onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                          className="h-7 shrink-0 rounded-md border border-borderSubtle bg-surfaceAlt px-2 text-xs text-ink"
                        >
                          <option value={5}>5 sao - Tuyệt vời</option>
                          <option value={4}>4 sao - Tốt</option>
                          <option value={3}>3 sao - Ổn</option>
                          <option value={2}>2 sao - Cần cải thiện</option>
                          <option value={1}>1 sao - Chưa đạt</option>
                        </select>
                      </div>
                      <input
                        required
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                        placeholder="Nhận xét về chất lượng sản phẩm, dịch vụ, giao đúng hẹn"
                        className="h-8 w-full rounded-md border border-borderSubtle bg-surfaceAlt px-3 text-xs text-ink placeholder:text-muted"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setReviewForm({ orderId: '', listingId: '', listingTitle: '', rating: 5, comment: '' })}
                          className="h-7 rounded-md px-2.5 text-xs text-muted hover:text-ink"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="h-7 rounded-md bg-accent px-3 text-xs font-medium text-white dark:bg-ink dark:text-canvas"
                        >
                          Gửi đánh giá
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
