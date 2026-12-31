import { useEffect, useMemo, useRef, useState } from'react';
import { Link, useNavigate, useSearchParams } from'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CheckCheck,
  ExternalLink,
  MapPin,
  MessageSquare,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  X
} from'lucide-react';
import { makeMessageThreadKey, useStore } from'../context/StoreContext';
import { FieldError } from'../components/FieldError';

const QUICK_PROMPTS_BUYER = [
  'Món này còn không bạn ơi? ',
  'Chiều nay hẹn xem trực tiếp ở cổng trường được không? ',
  'Mình đặt giữ chỗ qua KnosPay nhé? '
];

const QUICK_PROMPTS_SELLER = [
  'Món này vẫn còn nhé, bạn muốn hẹn giờ nào? ',
  'Bạn cứ đặt qua KnosPay để giữ hàng, nhận kiểm tra xong mới giải ngân nhé.',
  'Mình có thể giao ở cổng trường hoặc khu KTX đều tiện.'
];

const CAMPUS_MEETUP_SPOTS = [
  'Cổng chính trường',
  'Sảnh thư viện',
  'Sân KTX / Căn-tin',
  'Gửi file online (Drive/Zalo)'
];

const OFFER_PREFIX = '__UNICO_OFFER__|';
const OFFER_ACCEPTED_PREFIX = '__UNICO_OFFER_ACCEPTED__|';
const MEETUP_PREFIX = '__UNICO_MEETUP__|';

function parseStructuredMessage(text) {
  if (typeof text !== 'string') return { kind: 'text', text: '' };
  if (text.startsWith(OFFER_ACCEPTED_PREFIX)) {
    const raw = text.slice(OFFER_ACCEPTED_PREFIX.length);
    try {
      const data = JSON.parse(raw);
      return { kind: 'offer_accepted', ...data };
    } catch {
      return { kind: 'text', text };
    }
  }
  if (text.startsWith(OFFER_PREFIX)) {
    const raw = text.slice(OFFER_PREFIX.length);
    try {
      const data = JSON.parse(raw);
      return { kind: 'offer', ...data };
    } catch {
      return { kind: 'text', text };
    }
  }
  if (text.startsWith(MEETUP_PREFIX)) {
    const raw = text.slice(MEETUP_PREFIX.length);
    try {
      const data = JSON.parse(raw);
      return { kind: 'meetup', ...data };
    } catch {
      return { kind: 'text', text };
    }
  }
  return { kind: 'text', text };
}

function getMessagePreviewText(msg) {
  if (!msg) return 'Bắt đầu cuộc trò chuyện mới...';
  const parsed = parseStructuredMessage(msg.text);
  const prefix = msg.senderRole === 'seller' ? 'Người bán: ' : '';
  if (parsed.kind === 'offer_accepted') {
    return `${prefix}[Đã chốt giá ${Number(parsed.price || 0).toLocaleString('vi-VN')}₫]`;
  }
  if (parsed.kind === 'offer') {
    return `${prefix}[Đề xuất giá ${Number(parsed.price || 0).toLocaleString('vi-VN')}₫]`;
  }
  if (parsed.kind === 'meetup') {
    return `${prefix}[Hẹn giao dịch: ${parsed.spot || 'Tại trường'}]`;
  }
  return `${prefix}${parsed.text}`;
}

function formatMessageTime(iso) {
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

export default function MessagesPage({ onQuickOrder, onNotify }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    isMobile,
    allListings,
    listings,
    messages,
    unreadByThread,
    unreadMessagesCount,
    markThreadAsRead,
    markAllThreadsAsRead,
    handleSendMessage,
    user
  } = useStore();

  const [filterScope, setFilterScope] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const [composerMode, setComposerMode] = useState('none'); //'none'|'offer'|'meetup'
  const [offerPrice, setOfferPrice] = useState('');
  const [offerNote, setOfferNote] = useState('');
  const [meetupSpot, setMeetupSpot] = useState(CAMPUS_MEETUP_SPOTS[0]);
  const [meetupTime, setMeetupTime] = useState('17:30 chiều nay');
  const [meetupNote, setMeetupNote] = useState('');
  const [composerErrors, setComposerErrors] = useState({});

  const messagesEndRef = useRef(null);

  const pool = allListings.length ? allListings : listings;
  const requestedListingId = searchParams.get('listingId') || '';
  const requestedBuyerId = searchParams.get('buyerId') || '';

  const allThreads = useMemo(() => {
    const listingMap = new Map(pool.map((item) => [item.id, item]));
    const grouped = new Map();

    for (const msg of messages) {
      const lid = msg.listingId || 'general';
      const listingObj = listingMap.get(lid) || null;
      const buyerKey =
        msg.buyerId ||
        (msg.senderRole === 'buyer' && msg.senderId ? msg.senderId : '') ||
        (msg.senderId && listingObj?.sellerId && msg.senderId !== listingObj.sellerId ? msg.senderId : '');
      const threadKey = makeMessageThreadKey(lid, buyerKey);
      if (!grouped.has(threadKey)) {
        grouped.set(threadKey, {
          threadKey,
          listingId: lid,
          buyerId: buyerKey,
          listingTitle: listingObj?.title || msg.listingTitle || 'Trao đổi sản phẩm UniCo',
          listing: listingObj,
          messages: []
        });
      }
      grouped.get(threadKey).messages.push(msg);
    }

    if (requestedListingId) {
      const requestedListing = listingMap.get(requestedListingId) || null;
      const isSellerOfRequested = Boolean(user?.id && requestedListing?.sellerId === user.id);
      const targetBuyerId = requestedBuyerId || (isSellerOfRequested ? '' : user?.id || '');
      const requestedKey = makeMessageThreadKey(requestedListingId, targetBuyerId);
      const hasAnyForListing = Array.from(grouped.values()).some((t) => t.listingId === requestedListingId);
      if (!grouped.has(requestedKey) && (!isSellerOfRequested || requestedBuyerId || !hasAnyForListing)) {
        grouped.set(requestedKey, {
          threadKey: requestedKey,
          listingId: requestedListingId,
          buyerId: targetBuyerId,
          listingTitle: requestedListing?.title || 'Cuộc trò chuyện mới',
          listing: requestedListing,
          messages: []
        });
      }
    }

    const currentUserNameLower = String(user?.name || '').trim().toLowerCase();
    const result = Array.from(grouped.values())
      .filter((thread) => {
        if (requestedListingId && thread.listingId === requestedListingId) {
          if (!requestedBuyerId || thread.buyerId === requestedBuyerId) return true;
        }
        if (!user) return false;
        if (user.id && thread.listing?.sellerId && thread.listing.sellerId === user.id) return true;
        if (user.id && thread.buyerId && thread.buyerId === user.id) return true;
        if (user.id && thread.messages.some((m) => m.senderId === user.id || m.buyerId === user.id || m.sellerId === user.id)) {
          return true;
        }
        if (currentUserNameLower) {
          return thread.messages.some((m) =>
            !m.senderId &&
            !m.buyerId &&
            String(m.senderName || '').trim().toLowerCase().startsWith(currentUserNameLower)
          );
        }
        return false;
      })
      .map((thread) => {
        const sortedMsgs = [...thread.messages].sort((a, b) => {
          const ta = new Date(a.createdAt || 0).getTime();
          const tb = new Date(b.createdAt || 0).getTime();
          return ta - tb;
        });
        const lastMessage = sortedMsgs[sortedMsgs.length - 1] || null;
        const isMyShopListing = Boolean(
          user?.id && thread.listing?.sellerId && thread.listing.sellerId === user.id
        );

        return {
          ...thread,
          messages: sortedMsgs,
          lastMessage,
          lastTimestamp: lastMessage?.createdAt
            ? new Date(lastMessage.createdAt).getTime()
            : Number.MAX_SAFE_INTEGER,
          isMyShopListing,
          unreadCount: unreadByThread[thread.threadKey] || 0
        };
      });

    result.sort((a, b) => b.lastTimestamp - a.lastTimestamp);
    return result;
  }, [pool, messages, requestedListingId, requestedBuyerId, user, unreadByThread]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allThreads.filter((thread) => {
      if (filterScope ==='selling'&& !thread.isMyShopListing) return false;
      if (filterScope ==='buying'&& thread.isMyShopListing) return false;
      if (filterScope ==='unread'&& thread.unreadCount <= 0) return false;

      if (!q) return true;
      const matchTitle = thread.listingTitle.toLowerCase().includes(q);
      const matchSeller = (thread.listing?.sellerName ||'').toLowerCase().includes(q);
      const matchMsg = thread.messages.some(
        (m) =>
          (m.text ||'').toLowerCase().includes(q) ||
          (m.senderName ||'').toLowerCase().includes(q)
      );
      return matchTitle || matchSeller || matchMsg;
    });
  }, [allThreads, filterScope, searchQuery]);

  const activeThreadKey = useMemo(() => {
    if (requestedListingId) {
      if (requestedBuyerId) {
        const exact = allThreads.find(
          (t) => t.listingId === requestedListingId && t.buyerId === requestedBuyerId
        );
        if (exact) return exact.threadKey;
      }
      const byListing = allThreads.find((t) => t.listingId === requestedListingId);
      if (byListing) return byListing.threadKey;
    }
    return filteredThreads[0]?.threadKey || allThreads[0]?.threadKey || '';
  }, [requestedListingId, requestedBuyerId, allThreads, filteredThreads]);

  const activeThread = useMemo(
    () => allThreads.find((t) => t.threadKey === activeThreadKey) || null,
    [allThreads, activeThreadKey]
  );

  useEffect(() => {
    if (requestedListingId && isMobile) {
      setMobileShowChat(true);
    }
  }, [requestedListingId, isMobile]);

  const senderRole =
    user?.id && activeThread?.listing?.sellerId === user.id ? 'seller' : 'buyer';

  useEffect(() => {
    if (!activeThread) return;
    setText('');
    setComposerMode('none');
    if (activeThread.listing?.price) {
      const suggested = Math.max(1000, Math.round((Number(activeThread.listing.price) * 0.9) / 1000) * 1000);
      setOfferPrice(String(suggested));
    } else {
      setOfferPrice('');
    }
    setOfferNote('');
    setMeetupSpot(activeThread.listing?.location || CAMPUS_MEETUP_SPOTS[0]);
    setMeetupNote('');
  }, [activeThread?.threadKey, activeThread?.listing?.sellerId, activeThread?.listing?.price, activeThread?.listing?.location, user?.id]);

  useEffect(() => {
    if (!activeThread?.threadKey) return;
    if (isMobile && !mobileShowChat) return;
    const latestTs = activeThread.lastMessage?.createdAt
      ? new Date(activeThread.lastMessage.createdAt).getTime()
      : Date.now();
    markThreadAsRead(activeThread.threadKey, Math.max(Date.now(), Number.isFinite(latestTs) ? latestTs : Date.now()));
  }, [activeThread?.threadKey, activeThread?.messages?.length, activeThread?.lastMessage?.createdAt, isMobile, mobileShowChat, markThreadAsRead]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeThread?.threadKey, activeThread?.messages?.length]);

  function selectThread(thread) {
    if (!thread) return;
    const nextParams = { listingId: thread.listingId };
    if (thread.buyerId) nextParams.buyerId = thread.buyerId;
    setSearchParams(nextParams);
    markThreadAsRead(thread.threadKey, Date.now());
    if (isMobile) {
      setMobileShowChat(true);
    }
  }

  async function sendPayloadText(payloadText, successMsg = 'Đã gửi tin nhắn') {
    if (!activeThread || !payloadText.trim() || sending) return;
    setSending(true);
    try {
      await handleSendMessage({
        listingId: activeThread.listingId,
        listingTitle: activeThread.listingTitle,
        buyerId: activeThread.buyerId || undefined,
        senderRole,
        text: payloadText.trim()
      });
      if (onNotify) onNotify(successMsg);
      return true;
    } catch (err) {
      if (onNotify) onNotify(err.message ||'Không thể gửi tin nhắn');
      return false;
    } finally {
      setSending(false);
    }
  }

  async function onSubmitMessage(e) {
    e.preventDefault();
    const ok = await sendPayloadText(text);
    if (ok) setText('');
  }

  async function onSubmitOfferCard(e) {
    e.preventDefault();
    const priceNum = Number(offerPrice);
    if (!offerPrice || !Number.isFinite(priceNum) || priceNum < 1000) {
      setComposerErrors({ offerPrice: 'Mức giá đề xuất tối thiểu là 1.000₫.' });
      return;
    }
    if (priceNum > 100000000) {
      setComposerErrors({ offerPrice: 'Mức giá đề xuất tối đa là 100.000.000₫.' });
      return;
    }
    setComposerErrors({});
    const payload =`${OFFER_PREFIX}${JSON.stringify({
      price: Math.round(priceNum),
      originalPrice: Number(activeThread?.listing?.price || 0),
      note: offerNote.trim() ||'Đề xuất giao dịch nhanh tại trường / qua KnosPay'
    })}`;
    const ok = await sendPayloadText(payload,'Đã gửi thẻ đề xuất giá trong cuộc trò chuyện');
    if (ok) {
      setOfferNote('');
      setComposerMode('none');
    }
  }

  async function onSubmitMeetupCard(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!meetupSpot.trim()) nextErrors.meetupSpot = 'Vui lòng nhập điểm hẹn cụ thể.';
    if (!meetupTime.trim()) nextErrors.meetupTime = 'Vui lòng nhập thời gian hẹn.';
    if (Object.keys(nextErrors).length > 0) {
      setComposerErrors(nextErrors);
      return;
    }
    setComposerErrors({});
    const payload =`${MEETUP_PREFIX}${JSON.stringify({
      spot: meetupSpot.trim(),
      time: meetupTime.trim(),
      school: activeThread?.listing?.school || user?.school ||'Khuôn viên trường',
      note: meetupNote.trim()
    })}`;
    const ok = await sendPayloadText(payload,'Đã gửi thẻ hẹn điểm giao dịch tại trường/KTX');
    if (ok) {
      setMeetupNote('');
      setComposerMode('none');
    }
  }

  const sellingThreadsCount = useMemo(
    () => allThreads.filter((t) => t.isMyShopListing).length,
    [allThreads]
  );

  const activeItem = activeThread?.listing || null;
  const activeStock = typeof activeItem?.stock === 'number' ? activeItem.stock : 1;
  const isSoldOut2hand = activeItem?.type === '2hand' && activeStock <= 0;
  const quickPrompts =
    senderRole === 'seller' ? QUICK_PROMPTS_SELLER : QUICK_PROMPTS_BUYER;

  const acceptedOfferIds = useMemo(() => {    const set = new Set();
    for (const msg of activeThread?.messages || []) {
      const p = parseStructuredMessage(msg.text);
      if (p.kind === 'offer_accepted' && p.sourceOfferId) {
        set.add(p.sourceOfferId);
      }
    }
    return set;
  }, [activeThread?.messages]);

  async function handleAcceptBuyerOffer(offerMsg, parsedOffer) {
    if (senderRole !== 'seller' || sending) return;
    const priceNum = Math.round(Number(parsedOffer?.price || 0));
    if (!Number.isFinite(priceNum) || priceNum < 1000) return;
    const payload = `${OFFER_ACCEPTED_PREFIX}${JSON.stringify({
      price: priceNum,
      originalPrice: Number(parsedOffer?.originalPrice || activeItem?.price || 0),
      sourceOfferId: offerMsg.id,
      note: 'Người bán đã đồng ý chốt mức giá này — bạn có thể bấm tạo đơn ngay!'
    })}`;
    await sendPayloadText(payload, `Đã chốt mức giá ${priceNum.toLocaleString('vi-VN')}₫ cho khách`);
  }

  const showSidebar = !isMobile || !mobileShowChat;
  const showChatPane = !isMobile || mobileShowChat;

  return (
    <div className="w-full py-1 sm:py-2 space-y-4">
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
            <h1 className="text-base sm:text-lg font-medium text-ink">
              Hộp thư trao đổi HSSV
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {allThreads.length > 0 && unreadMessagesCount > 0 && (
            <button
              type="button"
              onClick={() => {
                markAllThreadsAsRead();
                if (onNotify) onNotify('Đã đánh dấu tất cả hội thoại là đã đọc');
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-2.5 text-xs font-medium text-ink transition-colors"
            >
              <CheckCheck className="h-3.5 w-3.5 text-positive" strokeWidth={1.7} />
              <span>Đọc hết ({unreadMessagesCount})</span>
            </button>
          )}
          <span className="rounded-lg bg-surface px-2.5 py-1 font-mono tabular-nums text-secondary">
            {allThreads.length} hội thoại
          </span>
        </div>
      </div>

      {allThreads.length === 0 ? (
        <div className="rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-8 sm:p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surfaceAlt text-secondary">
            <MessageSquare className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <h2 className="text-base font-medium text-ink">Chưa có cuộc trò chuyện nào</h2>
          <p className="text-xs sm:text-sm text-secondary max-w-md mx-auto">
            Bấm &ldquo;Liên hệ&rdquo; trên bất kỳ trang chi tiết sản phẩm hoặc dịch vụ nào để hỏi về tình trạng đồ, deadline hoặc điểm hẹn nhận tại trường.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
            >
              Khám phá tin đăng ngay
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl bg-surface shadow-[var(--shadow-sm)] overflow-hidden min-h-[560px]">
          {showSidebar && (
            <aside className="lg:col-span-4 flex flex-col bg-surface">
              <div className="p-3 space-y-2.5">
                <div className="input-shell flex h-9 items-center gap-2 rounded-lg bg-surfaceAlt px-3">
                  <Search className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.6} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên món, người gửi, nội dung..."
                    className="w-full bg-transparent text-xs text-ink placeholder:text-muted"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setFilterScope('all')}
                    className={`inline-flex h-7 shrink-0 items-center rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                      filterScope ==='all'
                        ? 'bg-ink text-canvas'
                        : 'bg-surfaceAlt text-secondary hover:text-ink'
                    }`}
                  >
                    Tất cả ({allThreads.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterScope('unread')}
                    className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                      filterScope ==='unread'
                        ? 'bg-ink text-canvas'
                        : 'bg-surfaceAlt text-secondary hover:text-ink'
                    }`}
                  >
                    <span>Chưa đọc</span>
                    {unreadMessagesCount > 0 && (
                      <span className="rounded-full bg-accent px-1.5 font-mono text-[10px] text-white">
                        {unreadMessagesCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterScope('buying')}
                    className={`inline-flex h-7 shrink-0 items-center rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                      filterScope ==='buying'
                        ? 'bg-ink text-canvas'
                        : 'bg-surfaceAlt text-secondary hover:text-ink'
                    }`}
                  >
                    Hỏi mua ({allThreads.length - sellingThreadsCount})
                  </button>
                  {user?.verified && (
                    <button
                      type="button"
                      onClick={() => setFilterScope('selling')}
                      className={`inline-flex h-7 shrink-0 items-center rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                        filterScope ==='selling'
                          ? 'bg-ink text-canvas'
                          : 'bg-surfaceAlt text-secondary hover:text-ink'
                      }`}
                    >
                      Khách hỏi shop ({sellingThreadsCount})
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 max-h-[580px]">
                {filteredThreads.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted">
                    Không tìm thấy hội thoại phù hợp bộ lọc.
                  </div>
                ) : (
                  filteredThreads.map((thread) => {
                    const isSelected = thread.threadKey === activeThread?.threadKey;
                    const lastMsg = thread.lastMessage;
                    const hasUnread = thread.unreadCount > 0;
                    return (
                      <button
                        key={thread.threadKey}
                        type="button"
                        onClick={() => selectThread(thread)}
                        className={`w-full text-left p-3 flex items-start gap-3 transition-colors duration-150 ${
                          isSelected ? 'bg-accentSoft/70' : 'hover:bg-surfaceAlt/70'
                        }`}
                      >
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surfaceAlt flex items-center justify-center">
                          {thread.listing?.image ? (
                            <img
                              src={thread.listing.image}
                              alt={thread.listingTitle}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <MessageSquare className="h-4 w-4 text-muted" strokeWidth={1.6} />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={`truncate text-xs ${
                                hasUnread ? 'font-semibold text-ink' : 'font-medium text-ink'
                              }`}
                            >
                              {thread.isMyShopListing ? (thread.messages.find((m) => m.senderRole === 'buyer')?.senderName || lastMsg?.senderName || 'Khách hàng UniCo').replace(/\s*\([^)]*\)$/, '') : thread.listing?.sellerName || lastMsg?.senderName || 'Thành viên UniCo'}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {lastMsg?.createdAt && (
                                <span className="font-mono text-[10px] tabular-nums text-muted">
                                  {formatMessageTime(lastMsg.createdAt)}
                                </span>
                              )}
                              {hasUnread && (
                                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-medium tabular-nums text-white">
                                  {thread.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {thread.isMyShopListing && (
                              <span className="shrink-0 rounded bg-positiveSoft px-1.5 py-0.5 text-[10px] font-medium text-positive">
                                Shop
                              </span>
                            )}
                            <p className="truncate text-[11px] font-medium text-secondary">
                              {thread.listingTitle}
                            </p>
                          </div>

                          <p
                            className={`truncate text-xs ${
                              hasUnread ? 'font-medium text-ink' : 'text-muted'
                            }`}
                          >
                            {getMessagePreviewText(lastMsg)}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>
          )}

          {showChatPane && (
            <section className="lg:col-span-8 flex flex-col bg-surfaceAlt/55">
              {!activeThread ? (
                <div className="flex-1 flex items-center justify-center p-8 text-xs text-muted">
                  Chọn một cuộc trò chuyện ở danh sách bên trái để xem nội dung.
                </div>
              ) : (
                <>
                  <div className="bg-surface p-3 sm:p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {isMobile && (
                          <button
                            type="button"
                            onClick={() => setMobileShowChat(false)}
                            aria-label="Quay lại danh sách hội thoại"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surfaceAlt text-ink"
                          >
                            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-ink">
                              {activeThread.isMyShopListing
                                ? (activeThread.messages.find((m) => m.senderRole === 'buyer')?.senderName || 'Khách hàng UniCo').replace(/\s*\([^)]*\)$/, '')
                                : (activeItem?.sellerName || 'Trao đổi nội khu HSSV')}
                            </span>
                            {!activeThread.isMyShopListing && activeItem?.verifiedSeller && (
                              <BadgeCheck className="h-4 w-4 shrink-0 text-positive" strokeWidth={1.6} />
                            )}
                          </div>
                          {activeItem?.school && (
                            <p className="truncate text-[11px] text-muted">{activeItem.school}</p>
                          )}
                        </div>
                      </div>

                      {activeItem?.sellerId && (
                        <Link
                          to={`/seller/${encodeURIComponent(activeItem.sellerId)}${
                            activeItem.sellerName
                              ?`?seller=${encodeURIComponent(activeItem.sellerName)}`
                              : ''
                          }`}
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-surfaceAlt px-2.5 text-xs font-medium text-ink transition-colors"
                        >
                          <Store className="h-3.5 w-3.5 text-secondary" strokeWidth={1.6} />
                          <span>Xem shop</span>
                        </Link>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-surfaceAlt/70 p-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {activeItem?.image && (
                          <img
                            src={activeItem.image}
                            alt={activeThread.listingTitle}
                            className="h-11 w-11 shrink-0 rounded-lg object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <Link
                            to={`/listing/${activeThread.listingId}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-accent truncate max-w-full"
                          >
                            <span className="truncate">{activeThread.listingTitle}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 text-muted" strokeWidth={1.6} />
                          </Link>
                          {activeItem && (
                            <div className="flex items-center gap-2 text-[11px] text-muted mt-0.5">
                              <span className="font-mono font-medium tabular-nums text-ink">
                                {Number(activeItem.price).toLocaleString('vi-VN')}₫
                              </span>
                              <span>·</span>
                              <span>
                                {activeItem.type === '2hand'
                                  ? (isSoldOut2hand ? 'Đã có người đặt' : `Còn ${activeStock} sản phẩm`)
                                  : (activeItem.type === 'service' ? 'Dịch vụ HSSV' : 'Đồ DIY thủ công')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {activeItem && onQuickOrder && !activeThread.isMyShopListing && (
                        <button
                          type="button"
                          disabled={isSoldOut2hand}
                          onClick={() => onQuickOrder(activeItem)}
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>{isSoldOut2hand ? 'Đã đặt' : 'Đặt mua'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 max-h-[360px] sm:max-h-[400px]">
                    {activeThread.messages.length === 0 ? (
                      <div className="rounded-xl bg-surface/70 p-6 text-center space-y-1.5 my-4">
                        <p className="text-xs font-medium text-ink">
                          Chưa có tin nhắn nào trong hội thoại này
                        </p>
                        <p className="text-xs text-muted">
                          Hãy hỏi người bán về tình trạng thực tế, đề xuất giá hoặc hẹn điểm giao dịch tại trường/KTX.
                        </p>
                      </div>
                    ) : (
                      activeThread.messages.map((m) => {
                        const isSellerMsg = m.senderRole === 'seller';
                        const isMyMsg = m.senderId && user?.id ? m.senderId === user.id : m.senderRole === senderRole;
                        const parsed = parseStructuredMessage(m.text);
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col max-w-[88%] sm:max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 ${
                              isMyMsg
                                ? 'ml-auto bg-accentSoft text-ink'
                                : 'mr-auto bg-surface text-ink'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 text-[11px] text-muted">
                              <span className="font-medium text-secondary">{m.senderName}</span>
                              <span className="shrink-0 font-mono text-[10px] tabular-nums">
                                {isSellerMsg ? 'Người bán' : 'Người mua'} · {formatMessageTime(m.createdAt)}
                              </span>
                            </div>

                            {parsed.kind === 'offer_accepted' ? (
                              <div className="rounded-xl border border-positive/25 bg-positiveSoft/50 shadow-[var(--shadow-sm)] p-3 space-y-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-positive">
                                  <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.9} />
                                  <span>Đã chốt giá thương lượng</span>
                                </div>
                                <div className="flex items-baseline gap-2">
                                  <span className="font-mono text-base font-semibold tabular-nums text-ink">
                                    {Number(parsed.price || 0).toLocaleString('vi-VN')}₫
                                  </span>
                                  {Number(parsed.originalPrice) > 0 && Number(parsed.originalPrice) !== Number(parsed.price) && (
                                    <span className="font-mono text-[11px] tabular-nums line-through text-muted">
                                      {Number(parsed.originalPrice).toLocaleString('vi-VN')}₫
                                    </span>
                                  )}
                                </div>
                                {parsed.note && (
                                  <p className="text-xs text-secondary leading-relaxed">{parsed.note}</p>
                                )}
                                {!activeThread.isMyShopListing && activeItem && onQuickOrder && (
                                  <div className="pt-0.5">
                                    <button
                                      type="button"
                                      disabled={isSoldOut2hand}
                                      onClick={() =>
                                        onQuickOrder({
                                          ...activeItem,
                                          negotiatedPrice: Number(parsed.price),
                                          offerMessageId: m.id
                                        })
                                      }
                                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-positive px-3 text-xs font-semibold text-white shadow-[var(--shadow-positive)] hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                                    >
                                      <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.7} />
                                      <span>{isSoldOut2hand ? 'Sản phẩm đã đặt' : 'Tạo đơn với giá đã chốt'}</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : parsed.kind === 'offer' ? (
                              <div className="rounded-xl bg-surface/95 shadow-[var(--shadow-sm)] p-3 space-y-1.5">
                                <div className="flex items-center gap-1.5 text-[11px] font-medium text-accent">
                                  <Tag className="h-3.5 w-3.5" strokeWidth={1.7} />
                                  <span>Thẻ đề xuất giá</span>
                                </div>
                                <div className="flex items-baseline gap-2">
                                  <span className="font-mono text-base font-semibold tabular-nums text-ink">
                                    {Number(parsed.price || 0).toLocaleString('vi-VN')}₫
                                  </span>
                                  {Number(parsed.originalPrice) > 0 && (
                                    <span className="font-mono text-[11px] tabular-nums line-through text-muted">
                                      {Number(parsed.originalPrice).toLocaleString('vi-VN')}₫
                                    </span>
                                  )}
                                </div>
                                {parsed.note && (
                                  <p className="text-xs text-secondary leading-relaxed">{parsed.note}</p>
                                )}
                                {!isMyMsg && (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                    {senderRole === 'seller' ? (
                                      acceptedOfferIds.has(m.id) ? (
                                        <span className="inline-flex h-7 items-center gap-1 rounded-md bg-positiveSoft px-2.5 text-[11px] font-medium text-positive">
                                          <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
                                          Đã chốt giá này
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={sending}
                                          onClick={() => handleAcceptBuyerOffer(m, parsed)}
                                          className="inline-flex h-7 items-center gap-1 rounded-md bg-positive px-2.5 text-[11px] font-semibold text-white hover:opacity-95 disabled:opacity-50 transition-opacity"
                                        >
                                          <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
                                          Chốt giá này
                                        </button>
                                      )
                                    ) : (
                                      activeItem && onQuickOrder && (
                                        <button
                                          type="button"
                                          disabled={isSoldOut2hand}
                                          onClick={() =>
                                            onQuickOrder({
                                              ...activeItem,
                                              negotiatedPrice: Number(parsed.price),
                                              offerMessageId: m.id
                                            })
                                          }
                                          className="inline-flex h-7 items-center gap-1 rounded-md bg-accent px-2.5 text-[11px] font-semibold text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                          <ShoppingBag className="h-3 w-3" strokeWidth={1.7} />
                                          <span>{isSoldOut2hand ? 'Đã đặt' : 'Chốt giá & tạo đơn'}</span>
                                        </button>
                                      )
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setText(
                                          `Mình đồng ý mức giá ${Number(parsed.price || 0).toLocaleString('vi-VN')}₫ nhé!`
                                        )
                                      }
                                      className="inline-flex h-7 items-center rounded-md bg-surfaceAlt px-2.5 text-[11px] font-medium text-ink"
                                    >
                                      Nhắn phản hồi
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : parsed.kind === 'meetup' ? (
                              <div className="rounded-xl bg-surface/95 shadow-[var(--shadow-sm)] p-3 space-y-1.5">
                                <div className="flex items-center gap-1.5 text-[11px] font-medium text-positive">
                                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.7} />
                                  <span>Hẹn điểm giao dịch nội khu (0đ ship)</span>
                                </div>
                                <div className="space-y-1 text-xs text-secondary">
                                  <div>
                                    Địa điểm: <span className="font-medium text-ink">{parsed.spot}</span>
                                  </div>
                                  <div className="inline-flex items-center gap-1">
                                    <CalendarClock className="h-3.5 w-3.5 text-muted" strokeWidth={1.6} />
                                    <span>
                                      Thời gian: <span className="font-medium text-ink">{parsed.time}</span>
                                    </span>
                                  </div>
                                  {parsed.school && (
                                    <div>
                                      Khu vực: <span className="font-medium text-ink">{parsed.school}</span>
                                    </div>
                                  )}
                                  {parsed.note && <p className="text-secondary pt-0.5">{parsed.note}</p>}
                                </div>
                                {!isMyMsg && (
                                  <div className="pt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setText(`Chốt hẹn tại ${parsed.spot} lúc ${parsed.time} nhé!`)
                                      }
                                      className="inline-flex h-7 items-center rounded-md bg-surfaceAlt px-2.5 text-[11px] font-medium text-ink"
                                    >
                                      Xác nhận điểm hẹn
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <p className="leading-relaxed whitespace-pre-wrap">{parsed.text}</p>
                            )}
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="bg-surface p-3 sm:p-4 space-y-2.5">
                    {composerMode ==='offer'&& (
                      <form
                        noValidate
                        onSubmit={onSubmitOfferCard}
                        className="rounded-xl bg-accentSoft/40 p-3 space-y-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-medium text-accent">
                            <Tag className="h-3.5 w-3.5" strokeWidth={1.7} />
                            Gửi thẻ đề xuất giá
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setComposerErrors({});
                              setComposerMode('none');
                            }}
                            aria-label="Đóng thẻ đề xuất giá"
                            className="text-muted hover:text-ink"
                          >
                            <X className="h-4 w-4" strokeWidth={1.6} />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <input
                              type="number"
                              step="1000"
                              aria-invalid={Boolean(composerErrors.offerPrice)}
                              value={offerPrice}
                              onChange={(e) => {
                                setOfferPrice(e.target.value);
                                if (composerErrors.offerPrice) setComposerErrors({});
                              }}
                              placeholder="Mức giá đề xuất (VNĐ)"
                              className={`h-9 w-full rounded-lg bg-surface px-3 font-mono tabular-nums text-ink focus:outline-none ${composerErrors.offerPrice ? 'ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : ''}`}
                            />
                            <FieldError message={composerErrors.offerPrice} />
                          </div>
                          <input
                            type="text"
                            value={offerNote}
                            onChange={(e) => setOfferNote(e.target.value)}
                            placeholder="Ghi chú (VD: Lấy trực tiếp tại cổng trường)"
                            className="h-9 rounded-lg bg-surface px-3 text-ink placeholder:text-muted"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setComposerMode('none');
                              setComposerErrors({});
                            }}
                            className="h-8 rounded-lg px-3 text-secondary hover:text-ink"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={sending}
                            className="h-8 rounded-lg bg-accent px-3.5 font-medium text-white hover:bg-accentHover disabled:opacity-50"
                          >
                            Gửi đề xuất giá
                          </button>
                        </div>
                      </form>
                    )}

                    {composerMode ==='meetup'&& (
                      <form
                        noValidate
                        onSubmit={onSubmitMeetupCard}
                        className="rounded-xl bg-positiveSoft/50 p-3 space-y-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-medium text-positive">
                            <MapPin className="h-3.5 w-3.5" strokeWidth={1.7} />
                            Gửi thẻ hẹn điểm giao dịch tại trường / KTX
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setComposerErrors({});
                              setComposerMode('none');
                            }}
                            aria-label="Đóng thẻ hẹn điểm"
                            className="text-muted hover:text-ink"
                          >
                            <X className="h-4 w-4" strokeWidth={1.6} />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {CAMPUS_MEETUP_SPOTS.map((spot) => (
                            <button
                              key={spot}
                              type="button"
                              onClick={() => {
                                setMeetupSpot(spot);
                                if (composerErrors.meetupSpot) setComposerErrors((prev) => ({ ...prev, meetupSpot: '' }));
                              }}
                              className={`rounded-full px-2.5 py-0.5 text-[11px] transition-colors ${
                                meetupSpot === spot
                                  ? 'bg-positive text-white'
                                  : 'bg-surface text-secondary hover:text-ink'
                              }`}
                            >
                              {spot}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <input
                              type="text"
                              aria-invalid={Boolean(composerErrors.meetupSpot)}
                              value={meetupSpot}
                              onChange={(e) => {
                                setMeetupSpot(e.target.value);
                                if (composerErrors.meetupSpot) setComposerErrors((prev) => ({ ...prev, meetupSpot: '' }));
                              }}
                              placeholder="Điểm hẹn cụ thể (VD: Cổng A, KTX B2)"
                              className={`h-9 w-full rounded-lg bg-surface px-3 text-ink placeholder:text-muted focus:outline-none ${composerErrors.meetupSpot ? 'ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : ''}`}
                            />
                            <FieldError message={composerErrors.meetupSpot} />
                          </div>
                          <div>
                            <input
                              type="text"
                              aria-invalid={Boolean(composerErrors.meetupTime)}
                              value={meetupTime}
                              onChange={(e) => {
                                setMeetupTime(e.target.value);
                                if (composerErrors.meetupTime) setComposerErrors((prev) => ({ ...prev, meetupTime: '' }));
                              }}
                              placeholder="Thời gian hẹn (VD: 17h30 chiều nay)"
                              className={`h-9 w-full rounded-lg bg-surface px-3 text-ink placeholder:text-muted focus:outline-none ${composerErrors.meetupTime ? 'ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : ''}`}
                            />
                            <FieldError message={composerErrors.meetupTime} />
                          </div>
                        </div>
                        <input
                          type="text"
                          value={meetupNote}
                          onChange={(e) => setMeetupNote(e.target.value)}
                          placeholder="Ghi chú thêm (VD: Kiểm tra sách xong thanh toán / giải ngân KnosPay)"
                          className="h-9 w-full rounded-lg bg-surface px-3 text-ink placeholder:text-muted"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setComposerMode('none');
                              setComposerErrors({});
                            }}
                            className="h-8 rounded-lg px-3 text-secondary hover:text-ink"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={sending}
                            className="h-8 rounded-lg bg-positive px-3.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
                          >
                            Gửi thẻ hẹn điểm
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {senderRole === 'buyer' && (
                        <button
                          type="button"
                          onClick={() =>
                            setComposerMode((prev) => (prev === 'offer' ? 'none' : 'offer'))
                          }
                          className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors ${
                            composerMode === 'offer'
                              ? 'bg-accentSoft text-accent'
                              : 'bg-surfaceAlt text-ink'
                          }`}
                        >
                          <Tag className="h-3 w-3" strokeWidth={1.7} />
                          <span>Đề xuất giá</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setComposerMode((prev) => (prev ==='meetup'? 'none' : 'meetup'))
                        }
                        className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors ${
                          composerMode ==='meetup'
                            ? 'bg-positiveSoft text-positive'
                            : 'bg-surfaceAlt text-ink'
                        }`}
                      >
                        <MapPin className="h-3 w-3" strokeWidth={1.7} />
                        <span>Hẹn điểm trường/KTX</span>
                      </button>
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-muted ml-1" strokeWidth={1.6} />
                      {quickPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => setText(prompt)}
                          className="shrink-0 rounded-full bg-surfaceAlt px-2.5 py-1 text-[11px] text-secondary hover:text-ink transition-colors"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>

                    <form onSubmit={onSubmitMessage} className="space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                          placeholder="Nhập tin nhắn trao đổi (VD: Hẹn giao cổng trường 17h30)..."
                          className="h-10 flex-1 rounded-xl bg-surfaceAlt px-3.5 text-xs text-ink placeholder:text-muted focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={sending || !text.trim()}
                          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>{sending ? 'Đang gửi' : 'Gửi'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
