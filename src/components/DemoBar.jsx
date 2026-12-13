import { RotateCcw, UserCheck, UserX, GraduationCap, ShieldAlert } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function DemoBar({ onNotify }) { const { isMobile, user, demoUsers, switchDemoUser, handleResetDemo, unverifiedOrderLimit } = useStore();

  const thptUser = demoUsers[0];
  const uniUser = demoUsers[1];

  async function onReset() {
    try {
      await handleResetDemo();
      onNotify('Đã đặt lại dữ liệu mẫu UniCo');
    } catch (err) {
      onNotify(err.message || 'Không thể đặt lại dữ liệu mẫu');
    }
  }

  return (
    <div className="border-b border-borderSubtle bg-surfaceAlt/60 text-xs">
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 py-2 ${
          isMobile ? 'overflow-x-auto no-scrollbar flex-nowrap' : 'flex-wrap'
        }`}
      >
        <div className={`flex items-center gap-2 ${isMobile ? 'flex-nowrap shrink-0' : 'flex-wrap'}`}>
          <span className="font-medium text-muted shrink-0">Demo</span>
          <button
            type="button"
            onClick={() => {
              switchDemoUser(null);
              onNotify(`Đang ở chế độ Khách chưa xác thực (tối đa ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫)`);
            }}
            className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
              !user
                ? 'border-borderStrong bg-surface text-ink shadow-[var(--shadow-sm)]'
                : 'border-borderSubtle bg-transparent text-secondary hover:border-borderStrong hover:text-ink'
            }`}
          >
            {!user && <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />}
            <UserX className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
            <span>{isMobile ? 'Khách' : 'Khách (chưa xác thực)'}</span>
          </button>
          {thptUser && (
            <button
              type="button"
              onClick={() => {
                switchDemoUser(thptUser);
                onNotify(`Đã chuyển sang ${thptUser.name} (${thptUser.school})`);
              }}
              className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
                user?.id === thptUser.id
                  ? 'border-borderStrong bg-surface text-ink shadow-[var(--shadow-sm)]'
                  : 'border-borderSubtle bg-transparent text-secondary hover:border-borderStrong hover:text-ink'
              }`}
            >
              {user?.id === thptUser.id && <span className="h-1.5 w-1.5 rounded-full bg-positive" aria-hidden="true" />}
              <UserCheck className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
              <span>{isMobile ? 'HS THPT' : 'HS THPT (Tùng Thiện)'}</span>
            </button>
          )}
          {uniUser && (
            <button
              type="button"
              onClick={() => {
                switchDemoUser(uniUser);
                onNotify(`Đã chuyển sang ${uniUser.name} (${uniUser.school})`);
              }}
              className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 ease-unslop ${
                user?.id === uniUser.id
                  ? 'border-borderStrong bg-surface text-ink shadow-[var(--shadow-sm)]'
                  : 'border-borderSubtle bg-transparent text-secondary hover:border-borderStrong hover:text-ink'
              }`}
            >
              {user?.id === uniUser.id && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />}
              <GraduationCap className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
              <span>{isMobile ? 'SV ĐH' : 'SV ĐH (Bách Khoa)'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!user?.verified && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-warning font-medium">
              <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>
                Giới hạn mua <span className="font-mono tabular-nums">&le; {unverifiedOrderLimit.toLocaleString('vi-VN')}₫</span> · Khóa đăng bán
              </span>
            </span>
          )}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-borderSubtle bg-surface px-2.5 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink transition-colors duration-150 ease-unslop"
          >
            <RotateCcw className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
            <span>{isMobile ? 'Reset' : 'Reset dữ liệu mẫu'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
