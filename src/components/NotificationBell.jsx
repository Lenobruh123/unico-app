import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, MessageSquare, Package, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

function getNotifIcon(type) {
  if (type === 'message') return <MessageSquare className="h-4 w-4 text-accent" strokeWidth={1.7} />;
  if (type === 'warning') return <ShieldAlert className="h-4 w-4 text-danger" strokeWidth={1.7} />;
  if (type === 'verify') return <ShieldCheck className="h-4 w-4 text-positive" strokeWidth={1.7} />;
  return <Package className="h-4 w-4 text-secondary" strokeWidth={1.7} />;
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isAuthenticated,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead
  } = useStore();

  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!isAuthenticated) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Thông báo"
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surfaceAlt text-secondary hover:bg-accentSoft hover:text-ink transition-colors duration-150 ease-unslop"
      >
        <Bell className="h-4 w-4" strokeWidth={1.6} />
        {unreadNotificationsCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-danger px-1 font-mono text-[10px] font-semibold leading-none text-white tabular-nums">
            {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-surface p-2 shadow-[var(--shadow-float)] z-50 space-y-1">
          <div className="flex items-center justify-between px-2.5 py-2 border-b border-surfaceAlt">
            <div className="text-xs font-semibold text-ink">
              Thông báo{' '}
              {unreadNotificationsCount > 0 && (
                <span className="font-mono text-[11px] font-normal text-muted tabular-nums">
                  ({unreadNotificationsCount} mới)
                </span>
              )}
            </div>
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-secondary hover:bg-surfaceAlt hover:text-ink transition-colors"
              >
                <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Đọc hết</span>
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-muted">
              Hiện chưa có thông báo mới nào.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-surfaceAlt/60">
              {notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(item.id);
                    setOpen(false);
                    if (item.to) navigate(item.to);
                  }}
                  className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-surfaceAlt ${
                    item.read ? 'opacity-70' : 'bg-surfaceAlt/35'
                  }`}
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surfaceAlt">
                    {getNotifIcon(item.type)}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink truncate">{item.title}</span>
                      {!item.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />}
                    </div>
                    <p className="text-[11px] leading-relaxed text-secondary line-clamp-2">{item.body}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
