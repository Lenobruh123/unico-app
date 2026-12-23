import { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Save, UserPen } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FieldError } from './FieldError';

const ROLE_OPTIONS = [
  'Học sinh THPT',
  'Sinh viên ĐH-CĐ',
  'Sinh viên Đại học / Cao đẳng',
  'Cựu học sinh / Cựu sinh viên',
  'Thành viên UniCo'
];

export default function AccountSettingsPanel({ onNotify }) {
  const { user, handleUpdateProfile, handleChangePassword } = useStore();

  const [name, setName] = useState(user?.name || '');
  const [school, setSchool] = useState(user?.school || '');
  const [role, setRole] = useState(user?.role || 'Học sinh THPT');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [profileErrors, setProfileErrors] = useState({});

  useEffect(() => {
    setName(user?.name || '');
    setSchool(user?.school || '');
    setRole(user?.role || 'Học sinh THPT');
  }, [user?.name, user?.school, user?.role]);

  if (!user) return null;

  async function onSaveProfile(e) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanSchool = school.trim();
    const nextErrors = {};
    if (cleanName.length < 2) {
      nextErrors.name = 'Họ tên cần có ít nhất 2 ký tự.';
    }
    if (cleanSchool.length < 2) {
      nextErrors.school = 'Vui lòng nhập tên trường THPT / Đại học hợp lệ.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setProfileErrors(nextErrors);
      return;
    }
    setProfileErrors({});
    setSavingProfile(true);
    try {
      await handleUpdateProfile({
        name: cleanName,
        school: cleanSchool,
        role: user.isAdmin ? undefined : role
      });
      onNotify?.('Đã cập nhật thông tin hồ sơ cá nhân.');
    } catch (err) {
      onNotify?.(err?.message || 'Không thể cập nhật hồ sơ lúc này.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function onSavePassword(e) {
    e.preventDefault();
    setPwdError('');
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwdError('Vui lòng điền đầy đủ các ô mật khẩu.');
      return;
    }
    if (newPassword.length < 6) {
      setPwdError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Mật khẩu nhập lại không khớp.');
      return;
    }
    if (newPassword === currentPassword) {
      setPwdError('Mật khẩu mới cần khác mật khẩu hiện tại.');
      return;
    }
    setSavingPwd(true);
    try {
      await handleChangePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify?.('Đã đổi mật khẩu thành công.');
    } catch (err) {
      const msg = err?.message || 'Không thể đổi mật khẩu.';
      setPwdError(msg);
      onNotify?.(msg);
    } finally {
      setSavingPwd(false);
    }
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <form
        noValidate
        onSubmit={onSaveProfile}
        className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-sm)] space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPen className="h-4 w-4 text-accent" strokeWidth={1.7} />
          <h2 className="text-sm font-medium text-ink">Chỉnh sửa hồ sơ cá nhân</h2>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-secondary mb-1">Họ và tên hiển thị</label>
            <input
              value={name}
              aria-invalid={Boolean(profileErrors.name)}
              onChange={(e) => {
                setName(e.target.value);
                if (profileErrors.name) setProfileErrors((prev) => ({ ...prev, name: '' }));
              }}
              maxLength={80}
              placeholder="VD: Nguyễn Minh Quân"
              className={`h-10 w-full rounded-xl px-3.5 text-ink placeholder:text-muted focus:outline-none transition-colors ${profileErrors.name ? 'bg-[#E05252]/[0.06] ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : 'bg-surfaceAlt focus:ring-2 focus:ring-accent/30'}`}
            />
            <FieldError message={profileErrors.name} />
          </div>

          <div>
            <label className="block font-medium text-secondary mb-1">Trường THPT / Đại học</label>
            <input
              value={school}
              aria-invalid={Boolean(profileErrors.school)}
              onChange={(e) => {
                setSchool(e.target.value);
                if (profileErrors.school) setProfileErrors((prev) => ({ ...prev, school: '' }));
              }}
              maxLength={120}
              placeholder="VD: THPT Tùng Thiện"
              className={`h-10 w-full rounded-xl px-3.5 text-ink placeholder:text-muted focus:outline-none transition-colors ${profileErrors.school ? 'bg-[#E05252]/[0.06] ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : 'bg-surfaceAlt focus:ring-2 focus:ring-accent/30'}`}
            />
            <FieldError message={profileErrors.school} />
          </div>

          {!user.isAdmin && (
            <div>
              <label className="block font-medium text-secondary mb-1">Vai trò học đường</label>
              <select
                value={ROLE_OPTIONS.includes(role) ? role : 'Thành viên UniCo'}
                onChange={(e) => setRole(e.target.value)}
                className="h-10 w-full rounded-xl bg-surfaceAlt px-3 text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50 transition-colors"
          >
            <Save className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{savingProfile ? 'Đang lưu...' : 'Lưu hồ sơ'}</span>
          </button>
        </div>
      </form>

      <form
        noValidate
        onSubmit={onSavePassword}
        className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-sm)] space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-secondary" strokeWidth={1.7} />
            <h2 className="text-sm font-medium text-ink">Đổi mật khẩu tài khoản</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-ink transition-colors"
          >
            {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showPwd ? 'Ẩn' : 'Hiện'}</span>
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-secondary mb-1">Mật khẩu hiện tại</label>
            <input
              type={showPwd ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu hiện tại"
              className="h-10 w-full rounded-xl bg-surfaceAlt px-3.5 text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-secondary mb-1">Mật khẩu mới</label>
              <input
                type={showPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Tối thiểu 6 ký tự"
                className="h-10 w-full rounded-xl bg-surfaceAlt px-3.5 text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="block font-medium text-secondary mb-1">Nhập lại mật khẩu mới</label>
              <input
                type={showPwd ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Khớp mật khẩu mới"
                className="h-10 w-full rounded-xl bg-surfaceAlt px-3.5 text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
          </div>

          <FieldError message={pwdError} />
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={savingPwd}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surfaceAlt px-4 text-xs font-medium text-ink hover:bg-accentSoft transition-colors disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>{savingPwd ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
