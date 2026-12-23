import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, WifiOff } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ServerStatusBanner() {
  const { backendStatus, retryBackendConnection } = useStore();
  const [showConnecting, setShowConnecting] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (backendStatus !== 'connecting') {
      setShowConnecting(false);
      return;
    }
    const timer = setTimeout(() => setShowConnecting(true), 2500);
    return () => clearTimeout(timer);
  }, [backendStatus]);

  if (backendStatus === 'online') return null;
  if (backendStatus === 'connecting' && !showConnecting) return null;

  const isWaking = backendStatus === 'waking' || backendStatus === 'connecting';

  async function handleRetry() {
    if (retrying || !retryBackendConnection) return;
    setRetrying(true);
    try {
      await retryBackendConnection();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs shadow-[var(--shadow-sm)] ${
        isWaking
          ? 'bg-warningSoft/80 text-ink'
          : 'bg-surfaceAlt text-secondary'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isWaking ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-warning" strokeWidth={2} />
        ) : (
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.8} />
        )}
        <span className="leading-snug">
          {isWaking
            ? 'Đang đánh thức máy chủ giao dịch... Bạn vẫn có thể xem trước danh mục mẫu và bộ lọc.'
            : 'Chưa kết nối được máy chủ lúc này — đang hiển thị bản xem trước danh mục (chỉ xem).'}
        </span>
      </div>

      <button
        type="button"
        disabled={retrying}
        onClick={handleRetry}
        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-surface px-2.5 text-[11px] font-medium text-ink shadow-sm hover:bg-surfaceAlt disabled:opacity-60 transition-colors"
      >
        <RefreshCw className={`h-3 w-3 ${retrying ? 'animate-spin' : ''}`} strokeWidth={1.8} />
        <span>{retrying ? 'Đang thử...' : isWaking ? 'Thử lại' : 'Kết nối lại'}</span>
      </button>
    </div>
  );
}
