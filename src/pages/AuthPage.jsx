import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogOut,
  Mail,
  Moon,
  School,
  Sun,
  User,
  X
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import UnicoLogo from '../components/UnicoLogo';
import { FieldError, FormErrorBanner } from '../components/FieldError';
import SCHOOL_THEMES from '../data/schoolThemes';
import { sendPasswordResetOtp, resetPasswordWithOtp } from '../services/api';

const ALL_SCHOOL_OPTIONS = Object.entries(SCHOOL_THEMES).map(([name, meta]) => ({
  name,
  shortCode: meta.shortCode || '',
  isThpt: name.startsWith('THPT')
}));

const THPT_PRIORITY = ['THPT Tùng Thiện', 'THPT Sơn Tây', 'THPT Xuân Khanh'];
const THPT_SCHOOLS = [
  ...THPT_PRIORITY.map((n) => ALL_SCHOOL_OPTIONS.find((s) => s.name === n)).filter(Boolean),
  ...ALL_SCHOOL_OPTIONS.filter((s) => s.isThpt && !THPT_PRIORITY.includes(s.name))
];
const UNI_SCHOOLS = ALL_SCHOOL_OPTIONS.filter((s) => !s.isThpt);

function normalizeSearchText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export default function AuthPage({ onNotify }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    theme,
    toggleTheme,
    handleLoginAccount,
    handleRegisterAccount,
    handleSendEduOtp,
    handleVerifyEduOtp,
    logoutUser
  } = useStore();

  const requestedTab = searchParams.get('tab');
  const rawRedirect = searchParams.get('redirect') || '';
  const redirectPath = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '';

  const [mode, setMode] = useState(() => (requestedTab === 'register' ? 'register' : 'login'));
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loginForm, setLoginForm] = useState({
    contact: '',
    password: ''
  });

  function clearFieldError(field) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }
  const [registerForm, setRegisterForm] = useState({
    name: '',
    role: 'Học sinh THPT',
    school: '',
    contact: '',
    password: ''
  });
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [pendingEduOtp, setPendingEduOtp] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpDemoMode, setOtpDemoMode] = useState(false);
  const [otpDemoCode, setOtpDemoCode] = useState('');
  const [otpNotice, setOtpNotice] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState('request');
  const [forgotContact, setForgotContact] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotShowPassword, setForgotShowPassword] = useState(false);
  const [forgotDemoCode, setForgotDemoCode] = useState('');
  const [forgotNotice, setForgotNotice] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotCooldown, setForgotCooldown] = useState(0);

  useEffect(() => {
    if (forgotCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setForgotCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [forgotCooldown]);

  function openForgotModal() {
    setForgotContact(loginForm.contact.trim());
    setForgotStep('request');
    setForgotCode('');
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setForgotDemoCode('');
    setForgotNotice('');
    setForgotError('');
    setForgotOpen(true);
  }

  function closeForgotModal() {
    if (forgotLoading) return;
    setForgotOpen(false);
  }

  async function handleSendForgotOtp(e) {
    e?.preventDefault?.();
    const clean = forgotContact.trim();
    if (!clean) {
      setForgotError('Vui lòng nhập Email hoặc SĐT đã đăng ký.');
      return;
    }
    if (forgotLoading) return;
    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await sendPasswordResetOtp(clean);
      setForgotDemoCode(res?.demoMode && res?.demoCode ? String(res.demoCode) : '');
      setForgotNotice(res?.message || 'Đã gửi mã OTP 6 chữ số.');
      setForgotCooldown(30);
      setForgotStep('reset');
    } catch (err) {
      setForgotError(err.message || 'Không thể gửi mã OTP lúc này.');
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleConfirmForgotReset(e) {
    e.preventDefault();
    if (forgotLoading) return;
    if (!/^\d{6}$/.test(forgotCode.trim())) {
      setForgotError('Vui lòng nhập đủ mã OTP gồm 6 chữ số.');
      return;
    }
    if (forgotNewPassword.length < 6) {
      setForgotError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('Mật khẩu nhập lại chưa khớp.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await resetPasswordWithOtp({
        contact: forgotContact.trim(),
        code: forgotCode.trim(),
        newPassword: forgotNewPassword
      });
      setLoginForm({ contact: forgotContact.trim(), password: '' });
      setForgotOpen(false);
      onNotify?.(res?.message || 'Đã đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.');
    } catch (err) {
      setForgotError(err.message || 'Không thể đặt lại mật khẩu. Vui lòng kiểm tra lại mã OTP.');
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleResendRegisterOtp() {
    if (!pendingEduOtp?.email || otpSending || otpCooldown > 0) return;
    setOtpSending(true);
    setOtpError('');
    try {
      const otpRes = await handleSendEduOtp({ email: pendingEduOtp.email });
      setOtpDemoMode(Boolean(otpRes?.demoMode));
      setOtpDemoCode(otpRes?.demoOtp || '');
      setOtpCooldown(Number.isFinite(Number(otpRes?.cooldownSeconds)) ? Math.max(0, Number(otpRes.cooldownSeconds)) : 30);
      setOtpNotice(otpRes?.message || `Đã gửi lại mã OTP tới ${pendingEduOtp.email}.`);
      onNotify?.(otpRes?.message || 'Đã gửi lại mã OTP');
    } catch (err) {
      setOtpError(err.message || 'Không thể gửi lại mã OTP.');
    } finally {
      setOtpSending(false);
    }
  }

  async function handleConfirmRegisterOtp(e) {
    e.preventDefault();
    if (!pendingEduOtp?.email || otpVerifying) return;
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpError('Vui lòng nhập đủ mã OTP gồm 6 chữ số.');
      return;
    }
    setOtpVerifying(true);
    setOtpError('');
    try {
      const res = await handleVerifyEduOtp({
        email: pendingEduOtp.email,
        code: otpCode.trim(),
        name: pendingEduOtp.name,
        role: pendingEduOtp.role,
        school: pendingEduOtp.school
      });
      onNotify?.(res.message || 'Xác thực OTP email .edu thành công!');
      setPendingEduOtp(null);
      navigate(redirectPath || '/profile');
    } catch (err) {
      setOtpError(err.message || 'Mã OTP không đúng hoặc đã hết hạn.');
    } finally {
      setOtpVerifying(false);
    }
  }

  const schoolSuggestions = useMemo(() => {
    const isThptRole = registerForm.role === 'Học sinh THPT';
    const ordered = isThptRole
      ? [...THPT_SCHOOLS, ...UNI_SCHOOLS]
      : [...UNI_SCHOOLS, ...THPT_SCHOOLS];
    const query = normalizeSearchText(registerForm.school);
    if (!query) return isThptRole ? THPT_SCHOOLS : UNI_SCHOOLS;
    return ordered.filter(
      (s) =>
        normalizeSearchText(s.name).includes(query) ||
        normalizeSearchText(s.shortCode).includes(query)
    );
  }, [registerForm.role, registerForm.school]);

  function selectSchoolOption(item) {
    setRegisterForm((prev) => ({
      ...prev,
      school: item.name,
      role: item.isThpt ? 'Học sinh THPT' : 'Sinh viên ĐH-CĐ'
    }));
    clearFieldError('school');
    setSchoolDropdownOpen(false);
    setActiveSuggestionIdx(-1);
  }

  function handleSchoolKeyDown(e) {
    if (!schoolDropdownOpen || schoolSuggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIdx((i) => (i + 1) % schoolSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIdx((i) => (i <= 0 ? schoolSuggestions.length - 1 : i - 1));
    } else if (e.key === 'Enter' && activeSuggestionIdx >= 0) {
      e.preventDefault();
      selectSchoolOption(schoolSuggestions[activeSuggestionIdx]);
    } else if (e.key === 'Escape') {
      setSchoolDropdownOpen(false);
      setActiveSuggestionIdx(-1);
    }
  }

  useEffect(() => {
    if (requestedTab === 'verify') {
      const next = new URLSearchParams({ section: 'verify' });
      if (redirectPath) next.set('redirect', redirectPath);
      navigate(`/profile?${next.toString()}`, { replace: true });
      return;
    }
    if (requestedTab === 'login' || requestedTab === 'register') {
      setMode(requestedTab);
      setErrorMsg('');
      setFieldErrors({});
    }
  }, [requestedTab, redirectPath, navigate]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrorMsg('');
    setFieldErrors({});
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', nextMode);
    setSearchParams(nextParams, { replace: true });
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const cleanContact = loginForm.contact.trim();
    const nextErrors = {};
    if (!cleanContact) {
      nextErrors.loginContact = 'Vui lòng nhập Email hoặc số điện thoại.';
    }
    if (!loginForm.password) {
      nextErrors.loginPassword = 'Vui lòng nhập mật khẩu.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg('');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    setFieldErrors({});
    try {
      const res = await handleLoginAccount({
        contact: cleanContact,
        password: loginForm.password
      });
      onNotify?.(res.message || `Chào mừng trở lại, ${res.user?.name || 'thành viên UniCo'}`);
      navigate(redirectPath || '/');
    } catch (err) {
      const msg = err.message || 'Email / SĐT hoặc mật khẩu không đúng.';
      setErrorMsg(msg);
      onNotify?.(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const nextErrors = {};
    const cleanName = registerForm.name.trim();
    const cleanSchool = registerForm.school.trim();
    const cleanContact = registerForm.contact.trim();
    if (cleanName.length < 2) {
      nextErrors.name = 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự).';
    }
    if (cleanSchool.length < 2) {
      nextErrors.school = 'Vui lòng nhập hoặc chọn trường đang học.';
    }
    if (!cleanContact) {
      nextErrors.contact = 'Vui lòng nhập Email hoặc số điện thoại.';
    } else if (cleanContact.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact)) {
      nextErrors.contact = 'Địa chỉ email chưa đúng định dạng.';
    } else if (!cleanContact.includes('@') && !/^[0-9+\s.-]{8,15}$/.test(cleanContact)) {
      nextErrors.contact = 'Vui lòng nhập email hợp lệ hoặc SĐT từ 8–15 chữ số.';
    }
    if (registerForm.password.length < 6) {
      nextErrors.password = `Mật khẩu cần tối thiểu 6 ký tự (hiện tại: ${registerForm.password.length}/6).`;
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg('');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    setFieldErrors({});
    try {
      const res = await handleRegisterAccount({
        name: registerForm.name,
        role: registerForm.role,
        school: registerForm.school,
        contact: registerForm.contact,
        password: registerForm.password
      });
      onNotify?.(res.message || 'Đã tạo tài khoản thành công.');
      if (res?.requiresEduOtp) {
        const cleanEmail = registerForm.contact.trim().toLowerCase();
        setPendingEduOtp({
          email: cleanEmail,
          name: registerForm.name.trim(),
          role: registerForm.role,
          school: registerForm.school.trim()
        });
        setOtpCode('');
        setOtpError('');
        setOtpSending(true);
        try {
          const otpRes = await handleSendEduOtp({ email: cleanEmail });
          setOtpDemoMode(Boolean(otpRes?.demoMode));
          setOtpDemoCode(otpRes?.demoOtp || '');
          setOtpCooldown(Number.isFinite(Number(otpRes?.cooldownSeconds)) ? Math.max(0, Number(otpRes.cooldownSeconds)) : 30);
          setOtpNotice(otpRes?.message || `Đã gửi mã OTP 6 số tới ${cleanEmail}.`);
        } catch (otpErr) {
          setOtpError(otpErr.message || 'Chưa gửi được mã OTP, hãy bấm Gửi lại mã.');
        } finally {
          setOtpSending(false);
        }
        return;
      }
      navigate(redirectPath || '/profile');
    } catch (err) {
      const msg = err.message || 'Không thể tạo tài khoản.';
      setErrorMsg(msg);
      onNotify?.(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (requestedTab === 'verify') return null;

  const isRegister = mode === 'register';

  return (
    <div className="min-h-[100svh] w-full bg-white dark:bg-[#101016] text-[#14141A] dark:text-[#F8F8FC] transition-colors">
      {/* ==================== DESKTOP SPLIT-SCREEN (lg+) ==================== */}
      <div className="hidden lg:grid min-h-[100svh] grid-cols-12 p-4 xl:p-6 gap-6 max-w-[1440px] mx-auto">
        <section className="col-span-6 xl:col-span-6 relative overflow-hidden rounded-[28px] auth-hero-mesh p-10 xl:p-12 flex flex-col justify-between shadow-[0_24px_60px_-18px_rgba(20,20,36,0.22)]">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-black/5 to-transparent dark:from-black/55 dark:via-transparent" />

          <div className="relative z-10 flex items-center justify-between">
            <Link
              to="/"
              aria-label="Về trang chủ UniCo"
              className="inline-flex items-center rounded-xl bg-white dark:bg-[#14141C] px-3.5 py-2 shadow-sm"
            >
              <UnicoLogo className="h-6" />
            </Link>
          </div>

          <div className="relative z-10 space-y-2.5 max-w-md text-white">
            <p className="text-sm font-medium text-white/85 tracking-wide">
              Chợ nội khu HSSV
            </p>
            <h2 className="text-3xl xl:text-4xl font-semibold leading-[1.18] tracking-tight">
              Mua bán 2hand, dịch vụ &amp; DIY ngay tại trường
            </h2>
          </div>
        </section>

        <section className="col-span-6 xl:col-span-6 relative flex flex-col justify-between px-8 xl:px-14 py-4">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#4A4A5A] dark:text-[#A6A6B8] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Trang chủ</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Đổi giao diện sáng tối"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-black/[0.04] dark:bg-white/[0.06] text-[#4A4A5A] dark:text-[#A6A6B8] hover:text-[#14141A] dark:hover:text-white transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <div className="mx-auto w-full max-w-[390px] space-y-6 my-auto py-6">
            <div className="space-y-2">
              <UnicoLogo variant="mark" className="h-7" />
              <h1 className="text-2xl xl:text-[1.75rem] font-semibold tracking-tight">
                {isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
              </h1>
              <p className="text-xs text-[#6A6A7D] dark:text-[#9A9AB0]">
                {isRegister
                  ? 'Tham gia chợ nội khu trường bạn trong vài giây.'
                  : 'Tiếp tục giao dịch an toàn cùng KnosPay.'}
              </p>
            </div>

            {user && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-black/[0.035] dark:bg-white/[0.05] px-3.5 py-2.5 text-xs">
                <span className="truncate text-[#4A4A5A] dark:text-[#C5C5D6]">
                  Đang dùng: <strong className="text-[#14141A] dark:text-white">{user.name}</strong>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <Link to="/profile" className="font-medium text-[#D94848] dark:text-[#FF8282] hover:underline">
                    Hồ sơ
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logoutUser();
                      onNotify?.('Đã đăng xuất.');
                    }}
                    className="text-[#6A6A7D] hover:text-[#D94848] transition-colors"
                    aria-label="Đăng xuất"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            <FormErrorBanner message={errorMsg} />

            {!isRegister ? (
              <form noValidate onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C5C5D6]">
                    Email hoặc số điện thoại
                  </label>
                  <input
                    type="text"
                    autoComplete="username"
                    aria-invalid={Boolean(fieldErrors.loginContact)}
                    value={loginForm.contact}
                    onChange={(e) => {
                      setLoginForm({ ...loginForm, contact: e.target.value });
                      clearFieldError('loginContact');
                    }}
                    placeholder="tenban@school.edu.vn hoặc 09xx..."
                    className={`h-11 w-full rounded-xl border px-3.5 text-sm placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.loginContact ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.04]' : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                  <FieldError message={fieldErrors.loginContact} />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C5C5D6]">
                      Mật khẩu
                    </label>
                    <button
                      type="button"
                      onClick={openForgotModal}
                      className="text-xs font-medium text-[#D94848] dark:text-[#FF8282] hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      aria-invalid={Boolean(fieldErrors.loginPassword)}
                      value={loginForm.password}
                      onChange={(e) => {
                        setLoginForm({ ...loginForm, password: e.target.value });
                        clearFieldError('loginPassword');
                      }}
                      placeholder="••••••••"
                      className={`h-11 w-full rounded-xl border pl-3.5 pr-10 text-sm placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.loginPassword ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.04]' : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6A6A7D] hover:text-[#14141A] dark:hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <FieldError message={fieldErrors.loginPassword} />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 w-full rounded-xl bg-[#E05252] dark:bg-[#F57B7B] text-sm font-medium text-white dark:text-[#14141A] shadow-[0_10px_24px_-6px_rgba(224,82,82,0.52)] hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
                >
                  {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>
              </form>
            ) : (
              <form noValidate onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C5C5D6]">Họ và tên</label>
                    <input
                      type="text"
                      aria-invalid={Boolean(fieldErrors.name)}
                      value={registerForm.name}
                      onChange={(e) => {
                        setRegisterForm({ ...registerForm, name: e.target.value });
                        clearFieldError('name');
                      }}
                      placeholder="Nguyễn Minh Khang"
                      className={`h-10 w-full rounded-xl border px-3 text-xs placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.name ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.04]' : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                    />
                    <FieldError message={fieldErrors.name} />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C5C5D6]">Vai trò</label>
                    <select
                      value={registerForm.role}
                      onChange={(e) => setRegisterForm({ ...registerForm, role: e.target.value })}
                      className="h-10 w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#171722] px-2.5 text-xs focus:border-[#E05252] dark:focus:border-[#F57B7B] focus:outline-none"
                    >
                      <option value="Học sinh THPT">Học sinh THPT</option>
                      <option value="Sinh viên ĐH-CĐ">Sinh viên ĐH-CĐ</option>
                    </select>
                  </div>
                </div>

                <div className="relative space-y-1">
                  <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C5C5D6]">Trường đang học</label>
                  <input
                    type="text"
                    autoComplete="off"
                    aria-invalid={Boolean(fieldErrors.school)}
                    value={registerForm.school}
                    onFocus={() => setSchoolDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setSchoolDropdownOpen(false), 120)}
                    onKeyDown={handleSchoolKeyDown}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, school: e.target.value });
                      setSchoolDropdownOpen(true);
                      setActiveSuggestionIdx(-1);
                      clearFieldError('school');
                    }}
                    placeholder="VD: THPT Tùng Thiện / ĐH Bách Khoa Hà Nội"
                    className={`h-10 w-full rounded-xl border px-3 text-xs placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.school ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.04]' : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                  <FieldError message={fieldErrors.school} />
                  {schoolDropdownOpen && schoolSuggestions.length > 0 && (
                    <ul
                      role="listbox"
                      className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-black/10 dark:border-white/[0.12] bg-white dark:bg-[#1A1A26] py-1 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.35)]"
                    >
                      {schoolSuggestions.map((item, idx) => {
                        const isSelected = registerForm.school.trim() === item.name;
                        const isHighlighted = idx === activeSuggestionIdx;
                        return (
                          <li key={item.name} role="option" aria-selected={isSelected}>
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                selectSchoolOption(item);
                              }}
                              onMouseEnter={() => setActiveSuggestionIdx(idx)}
                              className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                                isHighlighted || isSelected
                                  ? 'bg-[#E05252]/10 text-[#D94848] dark:bg-[#F57B7B]/15 dark:text-[#FF8A8A]'
                                  : 'text-[#14141A] dark:text-[#E8E8F2] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <School className="h-3.5 w-3.5 shrink-0 opacity-65" strokeWidth={1.7} />
                                <span className="truncate">{item.name}</span>
                              </span>
                              {item.shortCode && (
                                <span className="shrink-0 rounded-md bg-black/[0.05] dark:bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[#6A6A7D] dark:text-[#9A9AB0]">
                                  {item.shortCode}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C5C5D6]">Email hoặc SĐT</label>
                  <input
                    type="text"
                    autoComplete="username"
                    aria-invalid={Boolean(fieldErrors.contact)}
                    value={registerForm.contact}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, contact: e.target.value });
                      clearFieldError('contact');
                    }}
                    placeholder="tenban@school.edu.vn hoặc 09xx..."
                    className={`h-10 w-full rounded-xl border px-3 text-xs placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.contact ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.04]' : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                  <FieldError message={fieldErrors.contact} />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C5C5D6]">Mật khẩu</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      aria-invalid={Boolean(fieldErrors.password)}
                      value={registerForm.password}
                      onChange={(e) => {
                        setRegisterForm({ ...registerForm, password: e.target.value });
                        clearFieldError('password');
                      }}
                      placeholder="Tối thiểu 6 ký tự"
                      className={`h-10 w-full rounded-xl border pl-3 pr-9 text-xs placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.password ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.04]' : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6A6A7D]"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <FieldError message={fieldErrors.password} />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 w-full rounded-xl bg-[#E05252] dark:bg-[#F57B7B] text-sm font-medium text-white dark:text-[#14141A] shadow-[0_10px_24px_-6px_rgba(224,82,82,0.52)] hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
                >
                  {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
                </button>
              </form>
            )}

            <p className="text-center text-xs text-[#6A6A7D] dark:text-[#9A9AB0]">
              {isRegister ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
              <button
                type="button"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
                className="font-semibold text-[#D94848] dark:text-[#FF8282] hover:underline"
              >
                {isRegister ? 'Đăng nhập' : 'Đăng ký'}
              </button>
            </p>
          </div>

          <div className="text-center text-[11px] text-[#9A9AB0]">
            UniCo · KnosPay Escrow
          </div>
        </section>
      </div>

      {/* ==================== MOBILE FULL-SCREEN (< lg) ==================== */}
      <div className="lg:hidden relative min-h-[100svh] flex flex-col justify-between overflow-hidden px-6 pt-5 pb-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full auth-mobile-orb blur-xl"
        />

        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Về trang chủ"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-[#1B1C26] text-[#14141A] dark:text-white shadow-sm"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Đổi giao diện sáng tối"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-[#1B1C26] text-[#4A4A5A] dark:text-[#C5C5D6] shadow-sm"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="relative z-10 my-auto py-8 space-y-6">
          <div className="space-y-1.5">
            <UnicoLogo variant="mark" className="h-6 mb-2" />
            <h1 className="text-3xl font-semibold tracking-tight">
              {isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
            </h1>
            <p className="text-xs text-[#6A6A7D] dark:text-[#9A9AB0]">
              {isRegister ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
              <button
                type="button"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
                className="font-semibold text-[#D94848] dark:text-[#FF8282]"
              >
                {isRegister ? 'Đăng nhập' : 'Đăng ký'}
              </button>
            </p>
          </div>

          <FormErrorBanner message={errorMsg} className="rounded-2xl px-4" />

          {!isRegister ? (
            <form noValidate onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A8AA0]" strokeWidth={1.7} />
                  <input
                    type="text"
                    autoComplete="username"
                    aria-invalid={Boolean(fieldErrors.loginContact)}
                    value={loginForm.contact}
                    onChange={(e) => {
                      setLoginForm({ ...loginForm, contact: e.target.value });
                      clearFieldError('loginContact');
                    }}
                    placeholder="Email hoặc SĐT"
                    className={`h-12 w-full rounded-full border pl-11 pr-4 text-sm placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.loginContact ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.06]' : 'border-black/[0.12] dark:border-white/[0.12] bg-white/95 dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                </div>
                <FieldError message={fieldErrors.loginContact} className="px-2" />
              </div>

              <div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A8AA0]" strokeWidth={1.7} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    aria-invalid={Boolean(fieldErrors.loginPassword)}
                    value={loginForm.password}
                    onChange={(e) => {
                      setLoginForm({ ...loginForm, password: e.target.value });
                      clearFieldError('loginPassword');
                    }}
                    placeholder="Mật khẩu"
                    className={`h-12 w-full rounded-full border pl-11 pr-11 text-sm placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.loginPassword ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.06]' : 'border-black/[0.12] dark:border-white/[0.12] bg-white/95 dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8A8AA0]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FieldError message={fieldErrors.loginPassword} className="px-2" />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={openForgotModal}
                  className="text-xs font-medium text-[#D94848] dark:text-[#FF8282] hover:underline"
                >
                  Quên mật khẩu?
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#E05252] dark:bg-[#F57B7B] px-6 text-sm font-medium text-white dark:text-[#14141A] shadow-[0_10px_22px_-6px_rgba(224,82,82,0.55)] active:scale-[0.98] transition-all disabled:opacity-60"
                >
                  <span>{submitting ? 'Đang xử lý...' : 'Đăng nhập'}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </form>
          ) : (
            <form noValidate onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <div className="relative">
                  <User className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A8AA0]" strokeWidth={1.7} />
                  <input
                    type="text"
                    aria-invalid={Boolean(fieldErrors.name)}
                    value={registerForm.name}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, name: e.target.value });
                      clearFieldError('name');
                    }}
                    placeholder="Họ và tên"
                    className={`h-11 w-full rounded-full border pl-11 pr-4 text-sm placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.name ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.06]' : 'border-black/[0.12] dark:border-white/[0.12] bg-white/95 dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                </div>
                <FieldError message={fieldErrors.name} className="px-2" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {['Học sinh THPT', 'Sinh viên ĐH-CĐ'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegisterForm({ ...registerForm, role: r })}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-medium border transition-colors ${
                      registerForm.role === r
                        ? 'border-[#E05252] bg-[#E05252]/10 text-[#D94848] dark:border-[#F57B7B] dark:bg-[#F57B7B]/15 dark:text-[#FF8282]'
                        : 'border-black/10 dark:border-white/10 text-[#6A6A7D] dark:text-[#9A9AB0]'
                    }`}
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>{r === 'Học sinh THPT' ? 'THPT' : 'ĐH-CĐ'}</span>
                  </button>
                ))}
              </div>

              <div>
                <div className="relative">
                  <School className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A8AA0]" strokeWidth={1.7} />
                  <input
                    type="text"
                    autoComplete="off"
                    aria-invalid={Boolean(fieldErrors.school)}
                    value={registerForm.school}
                    onFocus={() => setSchoolDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setSchoolDropdownOpen(false), 120)}
                    onKeyDown={handleSchoolKeyDown}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, school: e.target.value });
                      setSchoolDropdownOpen(true);
                      setActiveSuggestionIdx(-1);
                      clearFieldError('school');
                    }}
                    placeholder="Trường đang học"
                    className={`h-11 w-full rounded-full border pl-11 pr-4 text-sm placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.school ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.06]' : 'border-black/[0.12] dark:border-white/[0.12] bg-white/95 dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                {schoolDropdownOpen && schoolSuggestions.length > 0 && (
                  <ul
                    role="listbox"
                    className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-52 overflow-y-auto rounded-2xl border border-black/10 dark:border-white/[0.12] bg-white dark:bg-[#1A1A26] py-1 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.38)]"
                  >
                    {schoolSuggestions.map((item, idx) => {
                      const isSelected = registerForm.school.trim() === item.name;
                      const isHighlighted = idx === activeSuggestionIdx;
                      return (
                        <li key={item.name} role="option" aria-selected={isSelected}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectSchoolOption(item);
                            }}
                            className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition-colors ${
                              isHighlighted || isSelected
                                ? 'bg-[#E05252]/10 text-[#D94848] dark:bg-[#F57B7B]/15 dark:text-[#FF8A8A]'
                                : 'text-[#14141A] dark:text-[#E8E8F2]'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <School className="h-3.5 w-3.5 shrink-0 opacity-65" strokeWidth={1.7} />
                              <span className="truncate">{item.name}</span>
                            </span>
                            {item.shortCode && (
                              <span className="shrink-0 rounded-md bg-black/[0.05] dark:bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[#6A6A7D] dark:text-[#9A9AB0]">
                                {item.shortCode}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                </div>
                <FieldError message={fieldErrors.school} className="px-2" />
              </div>

              <div>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A8AA0]" strokeWidth={1.7} />
                  <input
                    type="text"
                    autoComplete="username"
                    aria-invalid={Boolean(fieldErrors.contact)}
                    value={registerForm.contact}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, contact: e.target.value });
                      clearFieldError('contact');
                    }}
                    placeholder="Email hoặc SĐT"
                    className={`h-11 w-full rounded-full border pl-11 pr-4 text-sm placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.contact ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.06]' : 'border-black/[0.12] dark:border-white/[0.12] bg-white/95 dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                </div>
                <FieldError message={fieldErrors.contact} className="px-2" />
              </div>

              <div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A8AA0]" strokeWidth={1.7} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    value={registerForm.password}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, password: e.target.value });
                      clearFieldError('password');
                    }}
                    placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                    className={`h-11 w-full rounded-full border pl-11 pr-11 text-sm placeholder:text-[#9A9AB0] focus:outline-none transition-colors ${fieldErrors.password ? 'border-[#E05252] dark:border-[#F57B7B] bg-[#E05252]/[0.06]' : 'border-black/[0.12] dark:border-white/[0.12] bg-white/95 dark:bg-[#171722] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8A8AA0]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FieldError message={fieldErrors.password} className="px-2" />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#E05252] dark:bg-[#F57B7B] px-6 text-sm font-medium text-white dark:text-[#14141A] shadow-[0_10px_22px_-6px_rgba(224,82,82,0.55)] active:scale-[0.98] transition-all disabled:opacity-60"
                >
                  <span>{submitting ? 'Đang xử lý...' : 'Đăng ký'}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="relative z-10 text-center text-[11px] text-[#9A9AB0]">
          UniCo · Chợ nội khu HSSV &amp; KnosPay Escrow
        </div>
      </div>

      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#171722] p-6 shadow-2xl space-y-4 border border-black/10 dark:border-white/10">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-[#14141A] dark:text-[#F8F8FC]">
                  {forgotStep === 'request' ? 'Quên mật khẩu' : 'Đặt mật khẩu mới'}
                </h3>
                <p className="text-xs text-[#6A6A7D] dark:text-[#A4A4B8] leading-relaxed">
                  {forgotStep === 'request'
                    ? 'Nhập Email hoặc số điện thoại bạn đã đăng ký để nhận mã OTP 6 chữ số.'
                    : `Nhập mã OTP 6 chữ số đã gửi cho ${forgotContact.trim()} và chọn mật khẩu mới.`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForgotModal}
                aria-label="Đóng"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6A6A7D] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#14141A] dark:hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {forgotStep === 'request' ? (
              <form noValidate onSubmit={handleSendForgotOtp} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C4C4D4]">
                    Email hoặc số điện thoại
                  </label>
                  <input
                    type="text"
                    autoFocus
                    aria-invalid={Boolean(forgotError)}
                    value={forgotContact}
                    onChange={(e) => {
                      setForgotContact(e.target.value);
                      if (forgotError) setForgotError('');
                    }}
                    placeholder="tenban@school.edu.vn hoặc 09xx..."
                    className={`h-11 w-full rounded-xl border px-3.5 text-sm placeholder:text-[#9A9AB0] focus:outline-none ${forgotError ? 'border-[#E05252] bg-[#E05252]/[0.04]' : 'border-black/10 dark:border-white/15 bg-[#F7F7FA] dark:bg-[#101016] focus:border-[#E05252] dark:focus:border-[#F57B7B]'}`}
                  />
                  <FieldError message={forgotError} />
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="h-11 w-full rounded-xl bg-[#E05252] dark:bg-[#F57B7B] text-sm font-medium text-white dark:text-[#14141A] hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  {forgotLoading ? 'Đang gửi mã...' : 'Gửi mã OTP'}
                </button>
              </form>
            ) : (
              <form noValidate onSubmit={handleConfirmForgotReset} className="space-y-3">
                {forgotNotice && (
                  <p className="text-xs text-[#4A4A5A] dark:text-[#C4C4D4]">{forgotNotice}</p>
                )}

                {forgotDemoCode && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
                    <span>
                      <strong>Chế độ Demo OTP:</strong> Mã của bạn là{' '}
                      <span className="font-mono font-bold tracking-widest text-[#14141A] dark:text-white">{forgotDemoCode}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotCode(forgotDemoCode);
                        setForgotError('');
                      }}
                      className="rounded-lg bg-white dark:bg-[#232334] px-2.5 py-1 text-[11px] font-medium text-[#14141A] dark:text-white shadow-sm"
                    >
                      Điền nhanh mã
                    </button>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C4C4D4]">
                    Mã OTP 6 chữ số
                  </label>
                  <input
                    inputMode="numeric"
                    maxLength={6}
                    value={forgotCode}
                    onChange={(e) => {
                      setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                      if (forgotError) setForgotError('');
                    }}
                    placeholder="Nhập 6 chữ số"
                    className="h-11 w-full rounded-xl border border-black/10 dark:border-white/15 bg-[#F7F7FA] dark:bg-[#101016] px-3.5 font-mono text-base tracking-[0.28em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm focus:border-[#E05252] dark:focus:border-[#F57B7B] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C4C4D4]">
                    Mật khẩu mới
                  </label>
                  <div className="relative">
                    <input
                      type={forgotShowPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={forgotNewPassword}
                      onChange={(e) => {
                        setForgotNewPassword(e.target.value);
                        if (forgotError) setForgotError('');
                      }}
                      placeholder="Tối thiểu 6 ký tự"
                      className="h-11 w-full rounded-xl border border-black/10 dark:border-white/15 bg-[#F7F7FA] dark:bg-[#101016] pl-3.5 pr-10 text-sm placeholder:text-[#9A9AB0] focus:border-[#E05252] dark:focus:border-[#F57B7B] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setForgotShowPassword((v) => !v)}
                      aria-label={forgotShowPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6A6A7D] hover:text-[#14141A] dark:hover:text-white"
                    >
                      {forgotShowPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C4C4D4]">
                    Nhập lại mật khẩu mới
                  </label>
                  <input
                    type={forgotShowPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={forgotConfirmPassword}
                    onChange={(e) => {
                      setForgotConfirmPassword(e.target.value);
                      if (forgotError) setForgotError('');
                    }}
                    placeholder="Nhập lại mật khẩu mới"
                    className="h-11 w-full rounded-xl border border-black/10 dark:border-white/15 bg-[#F7F7FA] dark:bg-[#101016] px-3.5 text-sm placeholder:text-[#9A9AB0] focus:border-[#E05252] dark:focus:border-[#F57B7B] focus:outline-none"
                  />
                </div>

                <FieldError message={forgotError} />

                <div className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleSendForgotOtp}
                    disabled={forgotLoading || forgotCooldown > 0}
                    className="font-medium text-[#E05252] dark:text-[#F57B7B] hover:underline disabled:opacity-50"
                  >
                    {forgotCooldown > 0 ? `Gửi lại mã (${forgotCooldown}s)` : 'Gửi lại mã OTP'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep('request');
                      setForgotError('');
                    }}
                    className="text-[#6A6A7D] dark:text-[#A4A4B8] hover:underline"
                  >
                    Đổi Email / SĐT
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="h-11 w-full rounded-xl bg-[#E05252] dark:bg-[#F57B7B] text-sm font-medium text-white dark:text-[#14141A] hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  {forgotLoading ? 'Đang lưu mật khẩu...' : 'Đặt lại mật khẩu'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {pendingEduOtp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#171722] p-6 shadow-2xl space-y-4 border border-black/10 dark:border-white/10">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Bước 2 / 2 · eKYC Email Trường
              </div>
              <h3 className="text-lg font-semibold text-[#14141A] dark:text-[#F8F8FC]">
                Xác thực OTP email .edu.vn
              </h3>
              <p className="text-xs text-[#6A6A7D] dark:text-[#A4A4B8] leading-relaxed">
                Tài khoản đã được tạo! Nhập mã OTP 6 chữ số gửi tới{' '}
                <strong className="text-[#14141A] dark:text-white">{pendingEduOtp.email}</strong>{' '}
                để mở khóa tích xanh HSSV và quyền đăng bán ngay lập tức.
              </p>
            </div>

            {otpNotice && (
              <p className="text-xs text-[#4A4A5A] dark:text-[#C4C4D4]">{otpNotice}</p>
            )}

            {otpDemoMode && otpDemoCode && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
                <span>
                  <strong>Chế độ Demo OTP:</strong> Mã của bạn là{' '}
                  <span className="font-mono font-bold tracking-widest text-[#14141A] dark:text-white">{otpDemoCode}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOtpCode(otpDemoCode);
                    setOtpError('');
                  }}
                  className="rounded-lg bg-white dark:bg-[#232334] px-2.5 py-1 text-[11px] font-medium text-[#14141A] dark:text-white shadow-sm"
                >
                  Điền nhanh mã
                </button>
              </div>
            )}

            <form noValidate onSubmit={handleConfirmRegisterOtp} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#4A4A5A] dark:text-[#C4C4D4] mb-1">
                  Mã OTP 6 chữ số
                </label>
                <input
                  inputMode="numeric"
                  maxLength={6}
                  aria-invalid={Boolean(otpError)}
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (otpError) setOtpError('');
                  }}
                  placeholder="Nhập 6 chữ số"
                  className={`h-11 w-full rounded-xl border px-3.5 font-mono text-base tracking-[0.28em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm focus:outline-none ${otpError ? 'border-[#E05252] bg-[#E05252]/[0.04]' : 'border-black/10 dark:border-white/15 bg-[#F7F7FA] dark:bg-[#101016]'}`}
                />
                <FieldError message={otpError} />
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleResendRegisterOtp}
                  disabled={otpSending || otpCooldown > 0}
                  className="font-medium text-[#E05252] dark:text-[#F57B7B] hover:underline disabled:opacity-50"
                >
                  {otpSending ? 'Đang gửi...' : otpCooldown > 0 ? `Gửi lại mã (${otpCooldown}s)` : 'Gửi lại mã OTP'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingEduOtp(null);
                    navigate(redirectPath || '/profile');
                  }}
                  className="text-[#6A6A7D] dark:text-[#A4A4B8] hover:underline"
                >
                  Để sau (chưa mở khóa đăng bán)
                </button>
              </div>

              <button
                type="submit"
                disabled={otpVerifying || otpSending}
                className="h-11 w-full rounded-xl bg-[#E05252] dark:bg-[#F57B7B] text-sm font-medium text-white dark:text-[#14141A] hover:opacity-95 disabled:opacity-60 transition-opacity"
              >
                {otpVerifying ? 'Đang xác nhận...' : 'Xác nhận OTP & Mở khóa tích xanh'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
