import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  GraduationCap,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function AuthPage({ onNotify }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    demoUsers,
    unverifiedOrderLimit,
    switchDemoUser,
    handleRegisterBasicAccount,
    logoutUser
  } = useStore();

  const requestedTab = searchParams.get('tab');
  const redirectPath = searchParams.get('redirect') || '';

  const [mode, setMode] = useState(() => (requestedTab === 'register' ? 'register' : 'login'));
  const [basicForm, setBasicForm] = useState({
    name: '',
    role: 'Học sinh THPT',
    school: '',
    contact: ''
  });

  // Chuyển hướng các đường dẫn cũ /auth?tab=verify sang khu vực xác thực trong Hồ sơ cá nhân
  useEffect(() => {
    if (requestedTab === 'verify') {
      const next = new URLSearchParams({ section: 'verify' });
      if (redirectPath) next.set('redirect', redirectPath);
      navigate(`/profile?${next.toString()}`, { replace: true });
      return;
    }
    if (requestedTab === 'login' || requestedTab === 'register') {
      setMode(requestedTab);
    }
  }, [requestedTab, redirectPath, navigate]);

  function switchMode(nextMode) {
    setMode(nextMode);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', nextMode);
    setSearchParams(nextParams, { replace: true });
  }

  function handleBasicSubmit(e) {
    e.preventDefault();
    try {
      const res = handleRegisterBasicAccount(basicForm);
      if (onNotify) onNotify(res.message);
      navigate(redirectPath || '/profile');
    } catch (err) {
      if (onNotify) onNotify(err.message || 'Không thể tạo tài khoản');
    }
  }

  function handleSelectDemo(demoUser) {
    switchDemoUser(demoUser);
    if (demoUser) {
      if (onNotify) onNotify(`Đã đăng nhập tài khoản ${demoUser.name} (${demoUser.school})`);
      navigate(redirectPath || '/profile');
    } else {
      if (onNotify) onNotify('Đã chuyển sang chế độ Khách chưa xác thực');
    }
  }

  if (requestedTab === 'verify') return null;

  return (
    <div className="mx-auto max-w-4xl px-3 sm:px-6 py-4 sm:py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Quay lại</span>
        </button>
        {user && (
          <Link
            to="/profile"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-ink hover:border-borderStrong transition-colors"
          >
            <span>Vào hồ sơ cá nhân</span>
          </Link>
        )}
      </div>

      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-lg sm:text-xl font-medium tracking-[-0.015em] text-ink">
              Đăng nhập &amp; Đăng ký tài khoản
            </h1>
            <p className="text-xs sm:text-sm text-secondary max-w-2xl">
              Tạo tài khoản hoặc đăng nhập để lưu sản phẩm đã tim, nhắn tin và theo dõi đơn hàng. Việc{' '}
              <span className="font-medium text-ink">xác thực HSSV (eKYC)</span> được thực hiện riêng trong{' '}
              <Link to="/profile?section=verify" className="font-medium text-accent hover:underline">
                Hồ sơ cá nhân
              </Link>
              .
            </p>
          </div>
          {user && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                user.verified
                  ? 'border-positive/30 bg-positiveSoft text-positive'
                  : 'border-warning/30 bg-warningSoft text-warning'
              }`}
            >
              {user.verified ? (
                <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <ShieldAlert className="h-4 w-4" strokeWidth={1.6} />
              )}
              <span>
                {user.name} · {user.verified ? 'Đã xác thực HSSV' : 'Tài khoản cơ bản'}
              </span>
            </div>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Chọn đăng nhập hoặc đăng ký"
          className="grid grid-cols-2 gap-2 rounded-xl border border-borderSubtle bg-surfaceAlt/70 p-1.5 sm:max-w-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors ${
              mode === 'login'
                ? 'bg-surface text-ink shadow-[var(--shadow-sm)] border border-borderSubtle'
                : 'text-secondary hover:text-ink'
            }`}
          >
            <LogIn className="h-4 w-4" strokeWidth={1.6} />
            <span>Đăng nhập</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => switchMode('register')}
            className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors ${
              mode === 'register'
                ? 'bg-surface text-ink shadow-[var(--shadow-sm)] border border-borderSubtle'
                : 'text-secondary hover:text-ink'
            }`}
          >
            <UserPlus className="h-4 w-4" strokeWidth={1.6} />
            <span>Đăng ký mới</span>
          </button>
        </div>
      </section>

      {mode === 'login' ? (
        <section className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-sm)]">
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-ink">Đăng nhập nhanh bằng tài khoản mẫu</h2>
            <p className="text-xs text-muted">
              Chọn hồ sơ có sẵn để trải nghiệm đầy đủ vai trò Người mua, Kênh người bán &amp; KnosPay, hoặc chuyển sang tab Đăng ký mới để tạo tài khoản của bạn.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {demoUsers.map((demo, idx) => {
              const isActive = user?.id === demo.id;
              const Icon = idx === 0 ? UserCheck : GraduationCap;
              return (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => handleSelectDemo(demo)}
                  className={`btn-multiline whitespace-normal w-full text-left rounded-xl border p-4 transition-colors ${
                    isActive
                      ? 'border-positive/40 bg-positiveSoft/70'
                      : 'border-borderSubtle bg-surfaceAlt/50 hover:border-borderStrong'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-borderSubtle bg-surface text-ink">
                        <Icon className="h-4 w-4" strokeWidth={1.6} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-medium text-ink">{demo.name}</span>
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-positive" strokeWidth={1.7} />
                        </div>
                        <div className="truncate text-[11px] text-secondary">
                          {demo.role} · {demo.school}
                        </div>
                        <div className="truncate font-mono text-[10px] text-muted mt-0.5">
                          {demo.contact}
                        </div>
                      </div>
                    </div>
                    {isActive && (
                      <span className="shrink-0 rounded-full bg-positive px-2 py-0.5 text-[10px] font-medium text-white">
                        Đang dùng
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleSelectDemo(null)}
            className={`btn-multiline whitespace-normal w-full text-left rounded-xl border p-3.5 transition-colors ${
              !user
                ? 'border-warning/40 bg-warningSoft/60'
                : 'border-borderSubtle bg-surfaceAlt/40 hover:border-borderStrong'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-borderSubtle bg-surface text-muted">
                  <UserX className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <div className="text-xs font-medium text-ink">Tiếp tục với chế độ Khách (chưa đăng nhập)</div>
                  <div className="text-[11px] text-muted">
                    Xem chợ &amp; đặt đơn giá trị thấp &le; {unverifiedOrderLimit.toLocaleString('vi-VN')}₫
                  </div>
                </div>
              </div>
              {!user && (
                <span className="shrink-0 rounded-full bg-warning px-2 py-0.5 text-[10px] font-medium text-white">
                  Đang dùng
                </span>
              )}
            </div>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => switchMode('register')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
            >
              <span>Chưa có tài khoản? Đăng ký tài khoản mới</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>

            {user && (
              <button
                type="button"
                onClick={() => {
                  logoutUser();
                  if (onNotify) onNotify('Đã đăng xuất tài khoản hiện tại');
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-borderSubtle px-3 text-xs font-medium text-secondary hover:border-danger/40 hover:text-danger transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Đăng xuất</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleBasicSubmit}
          className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-sm)] text-xs"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-accent" strokeWidth={1.6} />
            <div>
              <h2 className="text-sm font-medium text-ink">Đăng ký tài khoản cơ bản</h2>
              <p className="text-[11px] text-muted">
                Dùng để lưu danh sách tim, nhắn tin và đặt đơn &le; {unverifiedOrderLimit.toLocaleString('vi-VN')}₫. Sau khi tạo, bạn có thể xác thực HSSV ngay trong Hồ sơ cá nhân.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-secondary mb-1">Họ và tên *</label>
              <input
                required
                value={basicForm.name}
                onChange={(e) => setBasicForm({ ...basicForm, name: e.target.value })}
                placeholder="VD: Lê Thu Hà"
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>
            <div>
              <label className="block font-medium text-secondary mb-1">Bậc học</label>
              <select
                value={basicForm.role}
                onChange={(e) => setBasicForm({ ...basicForm, role: e.target.value })}
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink"
              >
                <option value="Học sinh THPT">Học sinh THPT</option>
                <option value="Sinh viên ĐH-CĐ">Sinh viên ĐH-CĐ</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-secondary mb-1">Trường / Cơ sở đang học *</label>
              <input
                required
                value={basicForm.school}
                onChange={(e) => setBasicForm({ ...basicForm, school: e.target.value })}
                placeholder="VD: THPT Tùng Thiện / ĐH Quốc gia Hà Nội"
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>
            <div>
              <label className="block font-medium text-secondary mb-1">Email cá nhân hoặc SĐT/Zalo *</label>
              <input
                required
                value={basicForm.contact}
                onChange={(e) => setBasicForm({ ...basicForm, contact: e.target.value })}
                placeholder="VD: thuha@gmail.com hoặc 0912345678"
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>
          </div>

          <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3 text-[11px] text-secondary flex flex-wrap items-center justify-between gap-2">
            <span>Muốn đăng bán đồ 2hand, dịch vụ hoặc DIY? Hãy hoàn tất xác thực HSSV trong Hồ sơ cá nhân.</span>
            <Link
              to="/profile?section=verify"
              className="font-medium text-accent hover:underline shrink-0"
            >
              Đi tới Xác thực HSSV →
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex h-9 items-center rounded-lg border border-borderSubtle px-3.5 text-xs font-medium text-secondary hover:text-ink"
            >
              Quay lại Đăng nhập
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-accent px-5 font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
            >
              Tạo tài khoản &amp; tiếp tục
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
