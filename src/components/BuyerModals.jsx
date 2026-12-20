import { useEffect, useMemo, useState } from'react';
import {
  Heart,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  X
} from'lucide-react';
import { Link } from'react-router-dom';
import { useStore } from'../context/StoreContext';
import { BlurTextSwap, SuccessCheck, triggerConfettiBurst } from'./MotionPrimitives';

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

const OFFER_PREFIX ='__UNICO_OFFER__|';
const MEETUP_PREFIX ='__UNICO_MEETUP__|';

function formatQuickChatText(text) {
  if (typeof text !=='string') return'';
  if (text.startsWith(OFFER_PREFIX)) {
    try {
      const data = JSON.parse(text.slice(OFFER_PREFIX.length));
      return`Đề xuất giá ${Number(data.price || 0).toLocaleString('vi-VN')}₫${data.note ?`— ${data.note}`: ''}`;
    } catch {
      return text;
    }
  }
  if (text.startsWith(MEETUP_PREFIX)) {
    try {
      const data = JSON.parse(text.slice(MEETUP_PREFIX.length));
      return`Hẹn giao dịch tại ${data.spot ||'trường'} (${data.time ||'thỏa thuận'})${data.note ?`— ${data.note}`: ''}`;
    } catch {
      return text;
    }
  }
  return text;
}

export function QuickChatModal({ listing, onClose, onNotify }) {
  const { isMobile, messages, handleSendMessage, markThreadAsRead, user } = useStore();
  const [text, setText] = useState('');
  const [senderRole, setSenderRole] = useState('buyer');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!listing) return;
    setSenderRole(user?.id && listing.sellerId === user.id ? 'seller' : 'buyer');
    setText('');
    markThreadAsRead(listing.id, Date.now());
  }, [listing, user, markThreadAsRead]);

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
      onNotify(err.message ||'Lỗi gửi tin nhắn');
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
        className={`group-fade w-full overflow-y-auto bg-surface shadow-[var(--shadow-float)] space-y-4 ${
          isMobile
            ? 'animate-sheet-up max-h-[90svh] rounded-t-2xl -0 px-4 pt-2 pb-safe'
            : 'max-h-[90svh] max-w-md rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-muted/35" aria-hidden="true"/>
        )}
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="min-w-0 pr-2">
            <h2 className="text-sm font-medium text-ink truncate">Chat trao đổi · {listing.sellerName}</h2>
            <p className="text-xs text-muted truncate">{listing.title}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to={`/messages?listingId=${encodeURIComponent(listing.id)}`}
              onClick={onClose}
              className="inline-flex h-7 items-center rounded-md bg-surfaceAlt px-2 text-[11px] font-medium text-ink transition-colors"
            >
              Hộp thư đầy đủ
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="max-h-60 overflow-y-auto space-y-2 rounded-xl bg-surfaceAlt/60 p-3">
          {thread.length === 0 ? (
            <p className="text-xs text-muted text-center py-6">
              Chưa có tin nhắn. Hỏi về deadline, mẫu DIY hoặc điểm hẹn tại trường
            </p>
          ) : (
            thread.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg p-3 text-xs space-y-1 ${
                  m.senderRole ==='seller'
                    ? 'bg-surface text-ink'
                    : 'bg-accentSoft text-ink ml-4'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                  <span>{m.senderName}</span>
                  <span>{m.senderRole ==='seller'? 'Người bán' : 'Người mua'}</span>
                </div>
                <p className="leading-relaxed">{formatQuickChatText(m.text)}</p>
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
              className="h-7 rounded-md bg-surfaceAlt px-2 text-xs text-ink"
            >
              <option value="buyer">Người mua ({user?.name ||'Khách'})</option>
              <option value="seller">Người bán ({listing.sellerName})</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Nhập tin nhắn (VD: Hẹn giao cổng trường 17h)"
              className="h-9 flex-1 rounded-lg bg-surfaceAlt px-3 text-xs text-ink placeholder:text-muted"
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

export function FavoritesModal({ open, onClose, onSelectItem, onQuickOrder, onNotify }) {
  const {
    isMobile,
    favorites,
    removeFavorite,
    clearFavorites
  } = useStore();

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-center bg-black/55 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`group-fade w-full overflow-y-auto bg-surface shadow-[var(--shadow-float)] space-y-4 ${
          isMobile
            ? 'animate-sheet-up max-h-[92svh] rounded-t-2xl -0 px-4 pt-2 pb-safe'
            : 'max-h-[90svh] max-w-lg rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-muted/35" aria-hidden="true"/>
        )}
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" strokeWidth={1.75} />
            <h2 className="text-base font-medium text-ink">
              Sản phẩm đã tim{' '}
              <span className="font-mono text-xs tabular-nums text-muted ml-1">({favorites.length})</span>
            </h2>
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

        {favorites.length > 0 ? (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl bg-surfaceAlt/60 px-3">
              {favorites.map((item) => {
                const remainingStock = typeof item.stock ==='number'? item.stock : 1;
                const isSoldOut2hand = item.type ==='2hand'&& remainingStock <= 0;
                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onSelectItem) onSelectItem(item);
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left group"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-12 w-12 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-medium text-ink truncate group-hover:text-accent transition-colors">
                          {item.title}
                        </div>
                        <div className="text-secondary flex items-center gap-1.5 truncate">
                          <span className="font-mono font-medium tabular-nums text-ink">
                            {Number(item.price).toLocaleString('vi-VN')}₫
                          </span>
                          <span>·</span>
                          <span className="truncate">{item.school}</span>
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onQuickOrder && (
                        <button
                          type="button"
                          disabled={isSoldOut2hand}
                          onClick={() => {
                            onClose();
                            onQuickOrder(item);
                          }}
                          className="inline-flex h-8 items-center rounded-lg bg-accent px-2.5 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 ease-unslop"
                        >
                          {isSoldOut2hand ? 'Hết hàng' : 'Đặt mua'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          removeFavorite(item.id);
                          if (onNotify) onNotify('Đã bỏ tim sản phẩm.');
                        }}
                        aria-label="Bỏ tim sản phẩm"
                        title="Bỏ tim"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Heart className="h-4 w-4 fill-rose-500 text-rose-500" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  clearFavorites();
                  if (onNotify) onNotify('Đã xóa toàn bộ danh sách sản phẩm đã tim.');
                }}
                className="h-9 rounded-lg bg-surfaceAlt px-3 text-xs font-medium text-secondary hover:bg-accentSoft hover:text-ink transition-colors"
              >
                Bỏ tim tất cả
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas"
              >
                Tiếp tục khám phá
              </button>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center space-y-3">
            <Heart className="mx-auto h-7 w-7 text-muted" strokeWidth={1.5} />
            <p className="text-xs text-muted">
              Bạn chưa tim sản phẩm nào. Nhấn vào biểu tượng trái tim ở góc trên bên phải mỗi thẻ sản phẩm để lưu lại nhé!
            </p>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-lg bg-surfaceAlt px-4 text-xs font-medium text-ink"
            >
              Khám phá sản phẩm ngay
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function DirectCheckoutModal({ item, onClose, onOpenAuth, onOpenOrders, onNotify }) {
  const {
    isMobile,
    allListings,
    user,
    unverifiedOrderLimit,
    knosPayFeeRate,
    handleCheckoutOrder,
    handleConfirmPayment
  } = useStore();

  const [qty, setQty] = useState(1);
  const [paymentMode, setPaymentMode] = useState('knospay_escrow');
  const [paymentMethod, setPaymentMethod] = useState('VietQR');
  const [pickupNote, setPickupNote] = useState('Giao tại cổng trường / KTX (0đ ship)');
  const [orderRequirement, setOrderRequirement] = useState('');
  const [desiredDeadline, setDesiredDeadline] = useState('');
  const [lastOrder, setLastOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const liveItem = useMemo(
    () => (item ? allListings.find((l) => l.id === item.id) || item : null),
    [allListings, item]
  );

  const maxStock =
    liveItem?.type ==='2hand'
      ? (typeof liveItem.stock ==='number'? liveItem.stock : 1)
      : null;

  useEffect(() => {
    if (item) {
      setQty(1);
      setLastOrder(null);
      setSubmitting(false);
    } else {
      setLastOrder(null);
      setSubmitting(false);
    }
  }, [item]);

  useEffect(() => {
    if (paymentMode ==='knospay_escrow'&& paymentMethod ==='Campus COD') {
      setPaymentMethod('VietQR');
    }
  }, [paymentMode, paymentMethod]);

  function handleClose() {
    setLastOrder(null);
    setSubmitting(false);
    if (onClose) onClose();
  }

  if (!item || (!liveItem && !lastOrder)) return null;

  const subtotal = liveItem ? (Number(liveItem.price) || 0) * qty : 0;
  const overLimit = !user?.verified && subtotal > unverifiedOrderLimit;
  const knosPayFee =
    paymentMode ==='knospay_escrow'&& subtotal > 0
      ? Math.max(2000, Math.round((subtotal * knosPayFeeRate) / 1000) * 1000)
      : 0;
  const estimatedTotal = subtotal + knosPayFee;

  async function onCreateOrder(e) {
    e.preventDefault();
    if (!liveItem) return;
    setSubmitting(true);
    try {
      const ord = await handleCheckoutOrder({
        items: [{ ...liveItem, qty }],
        paymentMode,
        paymentMethod,
        pickupNote,
        orderRequirement,
        desiredDeadline
      });
      setLastOrder(ord);
      onNotify(
        ord.paymentMode ==='knospay_escrow'
          ?`Đã tạo đơn #${ord.orderCode} bảo vệ bởi KnosPay`
          :`Đã tạo đơn #${ord.orderCode} thanh toán trực tiếp`
      );
    } catch (err) {
      onNotify(err.message ||'Không thể tạo đơn hàng');
    } finally {
      setSubmitting(false);
    }
  }

  async function onSimulatePaid(evt) {
    if (!lastOrder?.id) return;
    setSubmitting(true);
    try {
      const updated = await handleConfirmPayment(lastOrder.id);
      setLastOrder(updated);
      triggerConfettiBurst(evt?.currentTarget);
      onNotify(
        updated.paymentMode ==='knospay_escrow'
          ?`KnosPay đã ghi nhận giữ tiền cho đơn #${updated.orderCode}`
          :`Đơn #${updated.orderCode} đã xác nhận thanh toán trực tiếp`
      );
    } catch (err) {
      onNotify(err.message ||'Lỗi xác nhận thanh toán');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-center bg-black/55 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={handleClose}
    >
      <div
        className={`group-fade w-full overflow-y-auto bg-surface shadow-[var(--shadow-float)] space-y-4 ${
          isMobile
            ? 'animate-sheet-up max-h-[92svh] rounded-t-2xl -0 px-4 pt-2 pb-safe'
            : 'max-h-[90svh] max-w-lg rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-muted/35" aria-hidden="true"/>
        )}
        <div className="flex items-center justify-between pb-3">
          <h2 className="text-base font-medium text-ink">Đặt mua &amp; Thanh toán UniCo</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {!user?.verified && (
          <div className="rounded-xl bg-warningSoft p-3.5 text-xs space-y-2">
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
                handleClose();
                onOpenAuth();
              }}
              className="inline-flex h-8 items-center rounded-lg bg-warning px-3 text-xs font-medium text-white shadow-[var(--shadow-warning)] hover:opacity-90"
            >
              Xác thực HSSV ngay
            </button>
          </div>
        )}

        {!lastOrder && liveItem && (
          <form onSubmit={onCreateOrder} className="space-y-4">
            <div className="rounded-xl bg-surfaceAlt/60 p-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-medium text-ink truncate">{liveItem.title}</div>
                <div className="text-secondary flex items-center gap-1.5">
                  <span className="font-mono tabular-nums">{Number(liveItem.price).toLocaleString('vi-VN')}₫</span>
                  <span>·</span>
                  <span>{liveItem.school}</span>
                  {maxStock !== null && (
                    <span className="text-[11px] tabular-nums text-muted">(Tồn: <span className="font-mono">{maxStock}</span>)</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Giảm số lượng"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-surface text-ink disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <span className="w-6 text-center font-mono font-medium tabular-nums text-ink">{qty}</span>
                <button
                  type="button"
                  disabled={maxStock !== null && qty >= maxStock}
                  onClick={() => setQty((q) => (maxStock !== null ? Math.min(maxStock, q + 1) : q + 1))}
                  aria-label="Tăng số lượng"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-surface text-ink disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-ink">1. Cơ chế bảo vệ thanh toán</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMode('knospay_escrow')}
                  className={`btn-multiline rounded-xl p-3 text-left text-xs transition-colors duration-150 ease-unslop ${
                    paymentMode ==='knospay_escrow'
                      ? 'bg-positiveSoft'
                      : 'bg-surfaceAlt/60'
                  }`}
                >
                  <div className="font-medium text-positive">KnosPay · Giữ tiền trung gian</div>
                  <p className="mt-1 text-xs text-secondary leading-relaxed">
                    Giữ tiền tới khi bạn xác nhận đã nhận đạt yêu cầu (phí {Math.round(knosPayFeeRate * 100)}%). An toàn cho Dịch vụ, DIY và đồ giá trị cao.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('direct')}
                  className={`btn-multiline rounded-xl p-3 text-left text-xs transition-colors duration-150 ease-unslop ${
                    paymentMode ==='direct'
                      ? 'bg-surfaceAlt'
                      : 'bg-surfaceAlt/60'
                  }`}
                >
                  <div className="font-medium text-ink">Thanh toán trực tiếp</div>
                  <p className="mt-1 text-xs text-secondary leading-relaxed">
                    Chuyển khoản thẳng cho người bán hoặc Campus COD tại trường (0đ phí trung gian).
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-ink">2. Kênh thanh toán</div>
              <div className={`grid gap-2 text-xs ${paymentMode === 'direct' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
                {['VietQR', 'MoMo', 'ZaloPay', ...(paymentMode === 'direct' ? ['Campus COD'] : [])].map((m) => {
                  const logoMap = {
                    VietQR: { src: './partners/vietqr.svg', imgClass: 'h-[20px] max-w-[82px]' },
                    MoMo: { src: './partners/momo.svg', imgClass: 'h-[24px] w-[24px] rounded-[5px]' },
                    ZaloPay: { src: './partners/zalopay.svg', imgClass: 'h-[18px] max-w-[82px]' }
                  };
                  const logo = logoMap[m];
                  const isSelected = paymentMethod === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      title={m}
                      aria-label={m}
                      onClick={() => setPaymentMethod(m)}
                      className={`flex h-11 items-center justify-center rounded-lg px-2.5 font-medium transition-all duration-150 ease-unslop ${
                        logo
                          ? isSelected
                            ? 'bg-white ring-2 ring-positive shadow-[var(--shadow-sm)] opacity-100'
                            : 'bg-white/85 dark:bg-white/90 opacity-60 hover:opacity-100'
                          : isSelected
                            ? 'bg-ink text-canvas ring-2 ring-positive'
                            : 'bg-surfaceAlt/60 text-ink hover:bg-surfaceAlt'
                      }`}
                    >
                      {logo ? (
                        <img
                          src={logo.src}
                          alt={m}
                          className={`w-auto object-contain ${logo.imgClass}`}
                        />
                      ) : (
                        <span>{m}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-secondary mb-1">Điểm hẹn giao / nhận tại trường</label>
                <input
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                  className="h-9 w-full rounded-lg bg-surfaceAlt px-3 text-ink"
                />
              </div>
              <div>
                <label className="block font-medium text-secondary mb-1">Hạn cần nhận / deadline</label>
                <input
                  value={desiredDeadline}
                  onChange={(e) => setDesiredDeadline(e.target.value)}
                  placeholder="VD: Chiều thứ 6 / 17h30 cổng trường"
                  className="h-9 w-full rounded-lg bg-surfaceAlt px-3 text-ink placeholder:text-muted"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-medium text-secondary mb-1">Yêu cầu riêng cho người bán (nếu có)</label>
              <input
                value={orderRequirement}
                onChange={(e) => setOrderRequirement(e.target.value)}
                placeholder="VD: Hoa len phối trắng-vàng, slide 15 trang"
                className="h-9 w-full rounded-lg bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>

            <div className="rounded-xl bg-surfaceAlt/60 p-4 text-xs space-y-1.5">
              <div className="flex justify-between text-secondary">
                <span>Tạm tính</span>
                <span className="font-mono tabular-nums">{subtotal.toLocaleString('vi-VN')}₫</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>{paymentMode ==='knospay_escrow'? 'Phí bảo vệ KnosPay' : 'Phí trung gian'}</span>
                <span className="font-mono tabular-nums">{knosPayFee.toLocaleString('vi-VN')}₫</span>
              </div>
              <div className="flex justify-between font-medium text-sm text-ink pt-2">
                <span>Tổng thanh toán</span>
                <span className="font-mono tabular-nums text-accent">{estimatedTotal.toLocaleString('vi-VN')}₫</span>
              </div>
            </div>

            {overLimit && (
              <p className="text-xs font-medium text-danger">
                Không thể đặt hàng — Đơn vượt hạn mức <span className="font-mono tabular-nums">{unverifiedOrderLimit.toLocaleString('vi-VN')}₫</span> của tài khoản chưa xác thực. Cần xác thực HSSV để tiếp tục.
              </p>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="h-9 rounded-lg bg-surfaceAlt px-3 text-xs font-medium text-secondary hover:bg-accentSoft hover:text-ink transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting || overLimit || (maxStock !== null && maxStock <= 0)}
                className="h-9 flex-1 rounded-lg bg-accent font-medium text-xs text-white shadow-[var(--shadow-accent)] hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
              >
                {submitting ? 'Đang tạo đơn' :`Đặt hàng (${estimatedTotal.toLocaleString('vi-VN')}₫)`}
              </button>
            </div>
          </form>
        )}

        {lastOrder && (
          <div className="rounded-xl bg-positiveSoft p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 font-medium text-ink">
              <span>Đơn mới tạo: <span className="font-mono tabular-nums">#{lastOrder.orderCode}</span></span>
              <span className="inline-flex items-center gap-1.5 text-positive">
                {(lastOrder.status ==='escrow_holding'|| lastOrder.status ==='paid'|| lastOrder.status ==='completed') && (
                  <SuccessCheck size={14} />
                )}
                <BlurTextSwap
                  text={STATUS_LABELS[lastOrder.status] || lastOrder.status}
                  swapKey={`${lastOrder.id}-${lastOrder.status}`}
                />
              </span>
            </div>
            <div className="text-secondary">
              Cơ chế: <span className="font-medium text-ink">{lastOrder.paymentMode ==='knospay_escrow'? 'KnosPay Giữ tiền trung gian' : 'Thanh toán trực tiếp'}</span> · Kênh: <span className="font-medium text-ink">{lastOrder.paymentMethod}</span> · Tổng:{' '}
              <span className="font-mono font-medium tabular-nums text-ink">{Number(lastOrder.totalAmount).toLocaleString('vi-VN')}₫</span>
            </div>
            {lastOrder.paymentPayload?.qrUrl && (
              <div className="flex flex-col items-center gap-2 rounded-lg bg-white p-3 text-[#14141A]">
                <img src={lastOrder.paymentPayload.qrUrl} alt={`QR ${lastOrder.orderCode}`} className="h-44 w-44 object-contain"/>
                <span className="text-xs font-medium">Nội dung CK: <span className="font-mono">{lastOrder.paymentPayload.transferContent}</span></span>
              </div>
            )}
            {lastOrder.paymentPayload?.deeplinkHint && (
              <div className="rounded-lg bg-surface p-2.5 text-xs text-secondary">
                Mô phỏng {lastOrder.paymentPayload.provider} · Nội dung: <span className="font-mono font-medium text-ink">{lastOrder.paymentPayload.transferContent}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {(lastOrder.status ==='awaiting_payment'|| lastOrder.status ==='confirmed_pickup') && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={(e) => onSimulatePaid(e)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-positive px-3.5 font-medium text-white shadow-[var(--shadow-positive)] hover:opacity-90"
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                  {lastOrder.paymentMode ==='knospay_escrow'? 'Giả lập chuyển tiền vào KnosPay' : 'Xác nhận đã thanh toán'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const targetId = lastOrder?.id;
                  handleClose();
                  onOpenOrders(targetId);
                }}
                className="inline-flex h-9 items-center rounded-lg bg-surface px-3.5 font-medium text-ink"
              >
                Theo dõi đơn và đánh giá
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex h-9 items-center rounded-lg bg-surfaceAlt px-3 font-medium text-secondary hover:text-ink"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
