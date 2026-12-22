import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';

export const PAYMENT_TIMEOUT_MS = 30 * 60 * 1000;

export function getOrderPaymentDeadline(order) {
  if (!order || order.status !== 'awaiting_payment') return null;
  if (order.paymentExpiresAt) {
    const ts = new Date(order.paymentExpiresAt).getTime();
    if (Number.isFinite(ts) && ts > 0) return ts;
  }
  if (order.paymentPayload?.expiresAt) {
    const ts = new Date(order.paymentPayload.expiresAt).getTime();
    if (Number.isFinite(ts) && ts > 0) return ts;
  }
  const createdTs = new Date(order.createdAt || 0).getTime();
  if (!Number.isFinite(createdTs) || createdTs <= 0) return null;
  return createdTs + PAYMENT_TIMEOUT_MS;
}

function formatRemaining(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function PaymentCountdown({ order, variant = 'banner', onExpired }) {
  const deadline = getOrderPaymentDeadline(order);
  const [now, setNow] = useState(() => Date.now());
  const expiredFiredRef = useRef('');

  useEffect(() => {
    if (!deadline) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  const remainingMs = deadline ? Math.max(0, deadline - now) : 0;
  const isExpired = Boolean(deadline && remainingMs <= 0);

  useEffect(() => {
    if (!isExpired || !order?.id) return;
    if (expiredFiredRef.current === order.id) return;
    expiredFiredRef.current = order.id;
    if (onExpired) onExpired(order);
  }, [isExpired, order, onExpired]);

  if (!deadline) return null;

  const isUrgent = remainingMs > 0 && remainingMs <= 5 * 60 * 1000;
  const isCritical = remainingMs <= 60 * 1000;

  if (variant === 'pill') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
          isExpired || isCritical
            ? 'bg-dangerSoft text-danger'
            : isUrgent
              ? 'bg-warningSoft text-warning'
              : 'bg-surfaceAlt text-secondary'
        }`}
        title="Thời gian còn lại trước khi hệ thống tự động hủy đơn"
      >
        <Clock className="h-3 w-3 shrink-0" strokeWidth={1.7} />
        {isExpired ? 'Hết hạn' : formatRemaining(remainingMs)}
      </span>
    );
  }

  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs ${
        isExpired || isCritical
          ? 'bg-dangerSoft text-danger'
          : isUrgent
            ? 'bg-warningSoft text-warning'
            : 'bg-surfaceAlt text-secondary'
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>
          {isExpired
            ? 'Đã quá hạn 30 phút chưa chuyển khoản — hệ thống đang tự động hủy đơn'
            : 'Tự động hủy nếu chưa chuyển khoản sau'}
        </span>
      </span>
      {!isExpired && (
        <span className="font-mono font-semibold tabular-nums text-ink">
          {formatRemaining(remainingMs)}
        </span>
      )}
    </div>
  );
}
