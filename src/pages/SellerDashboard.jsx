import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trash2,
  Plus,
  PackageCheck,
  Edit3,
  MessageSquare,
  ShieldCheck,
  Send,
  Lock,
  Scale,
  RotateCcw
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const STATUS_LABELS = {
  awaiting_payment: 'Chờ thanh toán',
  confirmed_pickup: 'Đã hẹn nhận tại trường',
  escrow_holding: 'KnosPay đang giữ tiền',
  paid: 'Đã thanh toán trực tiếp',
  delivered: 'Đã bàn giao · chờ duyệt',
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

export default function SellerDashboard({ onOpenSell, onEditListing, onOpenAuth, onNotify }) { const {
    isMobile,
    allListings,
    orders,
    messages,
    user,
    knosPayFeeRate,
    handleDeleteListing,
    handleUpdateOrderStatus,
    handleSendMessage
  } = useStore();

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [replyTextByListing, setReplyTextByListing] = useState({});
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [busyKey, setBusyKey] = useState('');
  const [mobileSection, setMobileSection] = useState('orders');

  const isVerifiedSeller = Boolean(user?.verified);

  const myListings = useMemo(() => {
    if (!isVerifiedSeller) return [];
    return allListings.filter((item) => item.sellerId === user.id);
  }, [allListings, isVerifiedSeller, user]);

  const myListingIds = useMemo(() => new Set(myListings.map((i) => i.id)), [myListings]);

  const myOrders = useMemo(() => {
    if (!isVerifiedSeller) return [];
    return orders.filter((ord) => {
      if (Array.isArray(ord.sellerIds) && ord.sellerIds.length > 0) {
        return ord.sellerIds.includes(user.id);
      }
      return (ord.items || []).some((it) => it.sellerId === user.id || myListingIds.has(it.id));
    });
  }, [orders, isVerifiedSeller, user, myListingIds]);

  const disputedOrders = useMemo(
    () => orders.filter((o) => o.status === 'disputed' && o.paymentMode === 'knospay_escrow'),
    [orders]
  );

  const myMessageThreads = useMemo(() => {
    if (!isVerifiedSeller) return [];
    return myListings
      .map((lst) => ({
        listing: lst,
        thread: messages.filter((m) => m.listingId === lst.id)
      }))
      .filter((entry) => entry.thread.length > 0 || Boolean(replyTextByListing[entry.listing.id]));
  }, [isVerifiedSeller, myListings, messages, replyTextByListing]);

  const totalSoldRevenue = myOrders
    .filter((o) => o.status === 'completed' || o.status === 'paid')
    .reduce((sum, o) => sum + Number(o.subtotal || o.totalAmount || 0), 0);

  const knosPayHoldingAmount = myOrders
    .filter((o) => o.paymentMode === 'knospay_escrow' && (o.status === 'escrow_holding' || o.status === 'delivered'))
    .reduce((sum, o) => sum + Number(o.subtotal || o.totalAmount || 0), 0);

  const platformKnosPayRevenue = orders
    .filter((o) => o.paymentMode === 'knospay_escrow' && o.status === 'completed')
    .reduce((sum, o) => sum + Number(o.knosPayFee || 0), 0);

  async function confirmDelete(id) {
    const key = `delete-${id}`;
    if (busyKey) return;
    setBusyKey(key);
    try {
      await handleDeleteListing(id);
      setConfirmDeleteId(null);
      onNotify('Đã xóa tin đăng khỏi hệ thống');
    } catch (err) {
      onNotify(err.message || 'Không thể xóa tin đăng');
    } finally {
      setBusyKey('');
    }
  }

  async function updateStatus(orderId, nextStatus, label, opts = {}) {
    const key = `order-${orderId}`;
    if (busyKey) return;
    setBusyKey(key);
    try {
      await handleUpdateOrderStatus(orderId, nextStatus, { actorRole: 'seller', ...opts });
      onNotify(label);
    } catch (err) {
      onNotify(err.message || 'Lỗi cập nhật trạng thái đơn');
    } finally {
      setBusyKey('');
    }
  }

  async function resolveDispute(orderId, decision) {
    const key = `dispute-${orderId}`;
    if (busyKey) return;
    setBusyKey(key);
    const note = (resolutionNotes[orderId] || '').trim();
    try {
      if (decision === 'refund') {
        await handleUpdateOrderStatus(orderId, 'cancelled', {
          actorRole: 'arbiter',
          resolutionNote: note || 'Trọng tài KnosPay chấp thuận khiếu nại và hoàn tiền 100% về người mua.'
        });
        onNotify('Trọng tài KnosPay đã hoàn tiền cho người mua và khôi phục tồn kho');
      } else {
        await handleUpdateOrderStatus(orderId, 'completed', {
          actorRole: 'arbiter',
          resolutionNote: note || 'Trọng tài KnosPay đối chiếu đạt chuẩn và giải ngân cho người bán.'
        });
        onNotify('Trọng tài KnosPay đã giải ngân đơn tranh chấp cho người bán');
      }
      setResolutionNotes((prev) => ({ ...prev, [orderId]: '' }));
    } catch (err) {
      onNotify(err.message || 'Không thể xử lý tranh chấp');
    } finally {
      setBusyKey('');
    }
  }

  async function sendSellerReply(listing) {
    const text = (replyTextByListing[listing.id] || '').trim();
    if (!text || busyKey) return;
    const key = `reply-${listing.id}`;
    setBusyKey(key);
    try {
      await handleSendMessage({
        listingId: listing.id,
        listingTitle: listing.title,
        senderRole: 'seller',
        text
      });
      setReplyTextByListing((prev) => ({ ...prev, [listing.id]: '' }));
      onNotify('Đã phản hồi tin nhắn của người mua');
    } catch (err) {
      onNotify(err.message || 'Lỗi gửi phản hồi');
    } finally {
      setBusyKey('');
    }
  }

  const showListings = !isMobile || mobileSection === 'listings';
  const showOrders = !isMobile || mobileSection === 'orders';
  const showMessages = !isMobile || mobileSection === 'messages';
  const showDisputes = disputedOrders.length > 0 && (!isMobile || mobileSection === 'disputes');

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 border-b border-borderSubtle">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-[-0.015em] text-ink">
            Kênh người bán và KnosPay
          </h1>
          <p className="text-xs sm:text-sm text-secondary mt-1">
            {user
              ? `${user.name} (${user.role}) · ${user.school} · ${user.verified ? 'Đã xác thực HSSV' : 'Chưa xác thực (khóa Kênh bán)'}`
              : 'Đang ở chế độ Khách chưa xác thực — hãy xác thực HSSV để mở Kênh bán'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex h-9 flex-1 sm:flex-none items-center justify-center rounded-lg border border-borderSubtle bg-surface px-4 text-xs font-medium text-ink hover:border-borderStrong transition-colors duration-150 ease-unslop"
          >
            Xác thực HSSV
          </button>
          <button
            type="button"
            onClick={onOpenSell}
            className="inline-flex h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas dark:hover:bg-ink/90 transition-colors duration-150 ease-unslop active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            Đăng tin mới
          </button>
        </div>
      </div>

      {!isVerifiedSeller ? (
        <div className="rounded-xl border border-warning/30 bg-warningSoft p-6 sm:p-8 text-center space-y-3">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-warning/30 bg-surface text-warning">
            <Lock className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <h2 className="text-base font-medium text-ink">
            Kênh người bán chỉ mở cho tài khoản đã xác thực HSSV
          </h2>
          <p className="mx-auto max-w-lg text-xs text-secondary leading-relaxed">
            Để đảm bảo an toàn cộng đồng trường học, tài khoản chưa xác thực không thể xem, sửa tin đăng hoặc xử lý đơn hàng. Hãy xác thực email .edu/.edu.vn hoặc thẻ HSSV để tiếp tục.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors duration-150 ease-unslop"
          >
            Xác thực tài khoản HSSV
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            <div className="rounded-xl border border-borderSubtle bg-surface p-3.5 sm:p-5 shadow-[var(--shadow-sm)]">
              <div className="text-[11px] sm:text-xs font-medium text-muted">Tin đăng của bạn</div>
              <div className="mt-1.5 sm:mt-2 font-mono text-xl sm:text-2xl font-medium tabular-nums text-ink">
                {myListings.length}
              </div>
            </div>
            <div className="rounded-xl border border-borderSubtle bg-surface p-3.5 sm:p-5 shadow-[var(--shadow-sm)]">
              <div className="text-[11px] sm:text-xs font-medium text-muted">Đơn hàng nhận được</div>
              <div className="mt-1.5 sm:mt-2 font-mono text-xl sm:text-2xl font-medium tabular-nums text-ink">
                {myOrders.length}
              </div>
            </div>
            <div className="rounded-xl border border-borderSubtle bg-surface p-3.5 sm:p-5 shadow-[var(--shadow-sm)]">
              <div className="text-[11px] sm:text-xs font-medium text-muted">KnosPay đang giữ hộ</div>
              <div className="mt-1.5 sm:mt-2 font-mono text-lg sm:text-2xl font-medium tabular-nums text-positive truncate">
                {knosPayHoldingAmount.toLocaleString('vi-VN')}₫
              </div>
            </div>
            <div className="rounded-xl border border-borderSubtle bg-surface p-3.5 sm:p-5 shadow-[var(--shadow-sm)]">
              <div className="text-[11px] sm:text-xs font-medium text-muted">Doanh thu của bạn</div>
              <div className="mt-1.5 sm:mt-2 font-mono text-lg sm:text-2xl font-medium tabular-nums text-ink truncate">
                {totalSoldRevenue.toLocaleString('vi-VN')}₫
              </div>
              <div className="mt-1 font-mono text-[11px] sm:text-xs tabular-nums text-muted truncate">
                Phí KnosPay ({Math.round(knosPayFeeRate * 100)}%): {platformKnosPayRevenue.toLocaleString('vi-VN')}₫
              </div>
            </div>
          </div>

          {isMobile && (
            <div
              role="tablist"
              aria-label="Phân mục kênh người bán"
              className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-borderSubtle bg-surface p-1.5 no-scrollbar"
            >
              {[
                { id: 'orders', label: 'Đơn hàng', count: myOrders.length },
                { id: 'listings', label: 'Kho tin', count: myListings.length },
                {
                  id: 'messages',
                  label: 'Tin nhắn',
                  count: myMessageThreads.reduce((s, t) => s + t.thread.length, 0)
                },
                ...(disputedOrders.length > 0
                  ? [{ id: 'disputes', label: 'Trọng tài', count: disputedOrders.length }]
                  : [])
              ].map((tab) => {
                const active = mobileSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMobileSection(tab.id)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
                      active
                        ? 'bg-ink text-canvas'
                        : 'bg-surfaceAlt text-secondary hover:text-ink'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono text-[11px] tabular-nums ${
                        active ? 'bg-canvas/20 text-canvas' : 'bg-surface text-muted'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
            {showListings && (
              <section className="lg:col-span-6 rounded-xl border border-borderSubtle bg-surface p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-medium text-ink">
                    Kho tin đăng <span className="font-mono text-xs tabular-nums text-muted ml-1">{myListings.length}</span>
                  </h2>
                  <span className="text-xs text-muted">Thuộc tài khoản hiện tại</span>
                </div>
                {myListings.length === 0 ? (
                  <p className="text-xs text-muted py-8 text-center">
                    Bạn chưa có tin đăng nào. Chọn Đăng tin mới để thêm sản phẩm, dịch vụ hoặc đồ DIY
                  </p>
                ) : (
                  <div className="divide-y divide-borderSubtle max-h-[520px] overflow-y-auto pr-1">
                    {myListings.map((item) => (
                      <div key={item.id} className="py-3 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-ink truncate max-w-full">{item.title}</span>
                              {typeof item.stock === 'number' && (
                                <span
                                  className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                                    item.stock > 0
                                      ? 'border-positive/25 bg-positiveSoft text-positive'
                                      : 'border-danger/25 bg-dangerSoft text-danger'
                                  }`}
                                >
                                  {item.stock > 0 ? `Còn ${item.stock} sản phẩm` : 'Hết hàng'}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-muted flex flex-wrap items-center gap-1.5">
                              <span className="font-mono tabular-nums text-secondary">
                                {Number(item.price).toLocaleString('vi-VN')}₫
                              </span>
                              <span>·</span>
                              <span>{item.school}</span>
                              <span>·</span>
                              <span className="font-mono tabular-nums">Đã hoàn tất {item.sold || 0}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onEditListing(item)}
                              aria-label={`Sửa ${item.title}`}
                              className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
                            >
                              <Edit3 className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(confirmDeleteId === item.id ? null : item.id)}
                              aria-label={`Xóa ${item.title}`}
                              className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-muted hover:bg-dangerSoft hover:text-danger transition-colors duration-150 ease-unslop"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                          </div>
                        </div>

                        {confirmDeleteId === item.id && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/30 bg-dangerSoft px-3 py-2 text-xs">
                            <span className="font-medium text-danger">Không thể hoàn tác — Xác nhận xóa vĩnh viễn tin này?</span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-8 sm:h-7 rounded-md px-2.5 text-secondary hover:text-ink"
                              >
                                Giữ lại
                              </button>
                              <button
                                type="button"
                                disabled={busyKey === `delete-${item.id}`}
                                onClick={() => confirmDelete(item.id)}
                                className="h-8 sm:h-7 rounded-md bg-danger px-3 font-medium text-white shadow-[var(--shadow-danger)] hover:opacity-90 disabled:opacity-50"
                              >
                                {busyKey === `delete-${item.id}` ? 'Đang xóa' : 'Xóa vĩnh viễn'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {(showOrders || showMessages) && (
              <div className="lg:col-span-6 space-y-4 sm:space-y-6">
                {showOrders && (
                  <section className="rounded-xl border border-borderSubtle bg-surface p-4 sm:p-5 space-y-4">
                    <h2 className="text-base font-medium text-ink">
                      Đơn hàng cần xử lý <span className="font-mono text-xs tabular-nums text-muted ml-1">{myOrders.length}</span>
                    </h2>
                    {myOrders.length === 0 ? (
                      <p className="text-xs text-muted py-4">
                        Tài khoản này chưa có đơn hàng nào. Dùng tài khoản khác đặt mua sản phẩm của {user.name} để kiểm thử
                      </p>
                    ) : (
                      <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                        {myOrders.map((ord) => {
                          const isEscrow = ord.paymentMode === 'knospay_escrow';
                          return (
                            <div key={ord.id} className="rounded-lg border border-borderSubtle bg-surfaceAlt/60 p-3.5 sm:p-4 space-y-2.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-medium text-ink">
                                  <Link to={`/orders/${encodeURIComponent(ord.id)}`} className="font-mono tabular-nums hover:text-accent hover:underline">#{ord.orderCode}</Link> · {isEscrow ? 'KnosPay Escrow' : 'Trực tiếp'} ({ord.paymentMethod})
                                </span>
                                <span className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE_STYLES[ord.status] || 'bg-surface text-ink border-borderSubtle'}`}>
                                  {STATUS_LABELS[ord.status] || ord.status}
                                </span>
                              </div>
                              <div className="text-secondary">
                                Người mua: <span className="font-medium text-ink">{ord.buyerName}</span> ({ord.buyerSchool}) · Tổng:{' '}
                                <span className="font-mono font-medium tabular-nums text-ink">{Number(ord.totalAmount).toLocaleString('vi-VN')}₫</span>
                              </div>
                              {(ord.orderRequirement || ord.desiredDeadline || ord.pickupNote) && (
                                <div className="text-xs text-muted space-y-0.5">
                                  {ord.pickupNote && <div>Điểm hẹn: {ord.pickupNote}</div>}
                                  {ord.desiredDeadline && <div>Hạn mong muốn: {ord.desiredDeadline}</div>}
                                  {ord.orderRequirement && <div>Yêu cầu riêng: {ord.orderRequirement}</div>}
                                </div>
                              )}
                              {Array.isArray(ord.statusHistory) && ord.statusHistory.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                                  {ord.statusHistory.map((step, idx) => (
                                    <span key={`${step.status}-${idx}`} className="rounded-md border border-borderSubtle bg-surface px-2 py-0.5">
                                      <span className="font-medium text-ink">{STATUS_LABELS[step.status] || step.status}</span>{' '}
                                      <span className="font-mono tabular-nums">· {formatOrderTime(step.at)}</span>
                                    </span>
                                  ))}
                                </div>
                              )}
                              {ord.disputeReason && (
                                <div className="rounded-lg border border-warning/30 bg-warningSoft p-2.5 text-xs text-warning">
                                  <span className="font-medium">Lý do khiếu nại:</span> {ord.disputeReason}
                                </div>
                              )}
                              {ord.resolutionNote && (
                                <div className="rounded-lg border border-positive/30 bg-positiveSoft p-2.5 text-xs text-positive">
                                  <span className="font-medium">Kết quả KnosPay:</span> {ord.resolutionNote}
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                {ord.status === 'escrow_holding' && (
                                  <button
                                    type="button"
                                    disabled={busyKey === `order-${ord.id}`}
                                    onClick={() =>
                                      updateStatus(ord.id, 'delivered', `Đã báo bàn giao đơn #${ord.orderCode}`)
                                    }
                                    className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-lg bg-accent px-3 font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
                                  >
                                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                                    {busyKey === `order-${ord.id}` ? 'Đang cập nhật' : 'Báo đã bàn giao'}
                                  </button>
                                )}
                                {isEscrow && ord.status === 'delivered' && (
                                  <span className="text-xs text-positive">
                                    Đang chờ người mua xác nhận đã nhận để KnosPay giải ngân
                                  </span>
                                )}
                                {!isEscrow && (ord.status === 'paid' || ord.status === 'confirmed_pickup') && (
                                  <button
                                    type="button"
                                    disabled={busyKey === `order-${ord.id}`}
                                    onClick={() =>
                                      updateStatus(ord.id, 'completed', `Đã hoàn tất đơn #${ord.orderCode}`)
                                    }
                                    className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-lg bg-positive px-3 font-medium text-white disabled:opacity-50"
                                  >
                                    <PackageCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                                    {busyKey === `order-${ord.id}` ? 'Đang cập nhật' : 'Xác nhận đã giao xong'}
                                  </button>
                                )}
                                {ord.status !== 'completed' && ord.status !== 'cancelled' && ord.status !== 'disputed' && (
                                  <button
                                    type="button"
                                    disabled={busyKey === `order-${ord.id}`}
                                    onClick={() => updateStatus(ord.id, 'cancelled', `Đã hủy đơn #${ord.orderCode}`)}
                                    className="inline-flex h-9 sm:h-8 items-center rounded-lg border border-borderSubtle bg-surface px-3 font-medium text-secondary hover:text-danger disabled:opacity-50"
                                  >
                                    Hủy đơn
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {showMessages && (
                  <section className="rounded-xl border border-borderSubtle bg-surface p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      <h2 className="text-base font-medium text-ink">
                        Tin nhắn trên tin đăng{' '}
                        <span className="font-mono text-xs tabular-nums text-muted ml-1">
                          {myMessageThreads.reduce((s, t) => s + t.thread.length, 0)}
                        </span>
                      </h2>
                    </div>
                    {myMessageThreads.length === 0 ? (
                      <p className="text-xs text-muted py-3">Chưa có câu hỏi nào trên các tin đăng của bạn</p>
                    ) : (
                      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1 text-xs">
                        {myMessageThreads.map(({ listing: lst, thread }) => (
                          <div key={lst.id} className="rounded-lg border border-borderSubtle bg-surfaceAlt/60 p-3 space-y-2">
                            <div className="font-medium text-ink truncate">{lst.title}</div>
                            <div className="space-y-1.5">
                              {thread.map((m) => (
                                <div key={m.id} className="rounded-md border border-borderSubtle bg-surface p-2 text-xs">
                                  <span className="font-medium text-accent">{m.senderName}: </span>
                                  <span className="text-ink">{m.text}</span>
                                </div>
                              ))}
                            </div>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                sendSellerReply(lst);
                              }}
                              className="flex gap-2"
                            >
                              <input
                                value={replyTextByListing[lst.id] || ''}
                                onChange={(e) => setReplyTextByListing((p) => ({ ...p, [lst.id]: e.target.value }))}
                                placeholder="Trả lời người mua"
                                className="h-9 sm:h-8 flex-1 rounded-lg border border-borderSubtle bg-surface px-3 text-xs text-ink placeholder:text-muted"
                              />
                              <button
                                type="submit"
                                disabled={busyKey === `reply-${lst.id}`}
                                className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
                              >
                                <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
                                {busyKey === `reply-${lst.id}` ? 'Đang gửi' : 'Gửi'}
                              </button>
                            </form>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {showDisputes && (
        <section className="rounded-xl border border-warning/30 bg-surface p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-warning" strokeWidth={1.5} />
            <h2 className="text-base font-medium text-ink">
              Trọng tài KnosPay · Đơn đang đóng băng đối chiếu{' '}
              <span className="font-mono text-xs tabular-nums text-muted ml-1">{disputedOrders.length}</span>
            </h2>
          </div>
          <p className="text-xs text-secondary">
            Khu vực mô phỏng bộ phận vận hành UniCo phân xử tranh chấp khi người mua yêu cầu KnosPay giữ tiền kiểm tra. Xem đầy đủ tại <Link to="/admin" className="font-medium text-accent hover:underline">Bảng kiểm duyệt Quản trị →</Link>
          </p>
          <div className="space-y-3">
            {disputedOrders.map((ord) => (
              <div key={ord.id} className="rounded-lg border border-warning/30 bg-warningSoft p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-medium tabular-nums text-ink">
                    <Link to={`/orders/${encodeURIComponent(ord.id)}`} className="hover:text-accent hover:underline">#{ord.orderCode}</Link> · {Number(ord.totalAmount).toLocaleString('vi-VN')}₫
                  </span>
                  <span className="font-medium text-warning">Đang đóng băng tiền</span>
                </div>
                <div className="text-secondary">
                  Người mua: <span className="font-medium text-ink">{ord.buyerName}</span> · Món:{' '}
                  <span className="font-medium text-ink">{ord.items?.map((i) => i.title).join(', ')}</span>
                </div>
                <div className="rounded-md bg-surface p-3 text-ink border border-borderSubtle space-y-1">
                  <div className="font-medium text-secondary">Khiếu nại cần xử lý gấp từ người mua:</div>
                  <blockquote className="hanging-quote text-ink leading-relaxed">{ord.disputeReason}</blockquote>
                </div>
                <input
                  value={resolutionNotes[ord.id] || ''}
                  onChange={(e) => setResolutionNotes((prev) => ({ ...prev, [ord.id]: e.target.value }))}
                  placeholder="Ghi chú kết luận đối chiếu của Trọng tài KnosPay (tùy chọn)"
                  className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-xs text-ink placeholder:text-muted"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyKey === `dispute-${ord.id}`}
                    onClick={() => resolveDispute(ord.id, 'refund')}
                    className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-lg bg-danger px-3 font-medium text-white shadow-[var(--shadow-danger)] hover:opacity-90 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Hoàn tiền cho người mua
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `dispute-${ord.id}`}
                    onClick={() => resolveDispute(ord.id, 'release')}
                    className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-lg bg-positive px-3 font-medium text-white shadow-[var(--shadow-positive)] hover:opacity-90 disabled:opacity-50"
                  >
                    <PackageCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Giải ngân cho người bán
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
