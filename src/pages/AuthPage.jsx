import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  CreditCard,
  GraduationCap,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  UserPlus,
  UserX
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { compareCardAndLiveFace, ensureFaceModelsLoaded } from '../utils/faceMatcher';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function validateImageFile(file) {
  if (!file) return { ok: true, error: '' };
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: 'Chỉ chấp nhận tệp ảnh JPG, PNG, WEBP hoặc GIF' };
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return { ok: false, error: 'Ảnh tải lên vượt quá giới hạn 5MB' };
  }
  return { ok: true, error: '' };
}

const VERIFY_METHODS = [
  {
    id: 'card_and_face',
    title: 'Thẻ HSSV + Đối chiếu khuôn mặt',
    desc: 'Xác thực tức thì cho HS THPT & SV chưa dùng email trường',
    badge: 'Duyệt ngay',
    icon: Camera
  },
  {
    id: 'edu_email',
    title: 'Email trường (.edu / .edu.vn)',
    desc: 'Nhập địa chỉ email học đường chính chủ để xác thực ngay',
    badge: 'Nhanh nhất',
    icon: Mail
  },
  {
    id: 'student_card',
    title: 'Chỉ tải ảnh thẻ HSSV',
    desc: 'Gửi ảnh thẻ để đối chiếu thủ công (hoặc chụp khuôn mặt để duyệt ngay)',
    badge: 'Chờ duyệt',
    icon: CreditCard
  }
];

export default function AuthPage({ onNotify }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    demoUsers,
    unverifiedOrderLimit,
    switchDemoUser,
    handleRegisterBasicAccount,
    handleVerifyStudent,
    logoutUser
  } = useStore();

  const requestedTab = searchParams.get('tab');
  const redirectPath = searchParams.get('redirect') || '';

  const [activeTab, setActiveTab] = useState(() => {
    if (requestedTab === 'verify') return 'verify';
    if (requestedTab === 'account') return 'account';
    return user && !user.verified ? 'verify' : 'account';
  });

  const [basicForm, setBasicForm] = useState({
    name: '',
    role: 'Học sinh THPT',
    school: '',
    contact: ''
  });

  const [verifyMethod, setVerifyMethod] = useState('card_and_face');
  const [verifyForm, setVerifyForm] = useState({
    name: user?.name || '',
    role: user?.role || 'Học sinh THPT',
    school: user?.school || '',
    contact: user?.contact || '',
    faceMatched: Boolean(user?.verified),
    faceSimilarity: user?.faceSimilarity ?? (user?.verified ? 92 : null),
    studentCardFile: null
  });

  const [cardPreviewUrl, setCardPreviewUrl] = useState('');
  const [cardFileError, setCardFileError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [matchingFace, setMatchingFace] = useState(false);
  const [faceFeedback, setFaceFeedback] = useState('');
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState('');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    if (requestedTab === 'verify' || requestedTab === 'account') {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  useEffect(() => {
    if (activeTab !== 'verify') {
      stopCamera();
      return;
    }
    if (verifyMethod === 'card_and_face') {
      ensureFaceModelsLoaded().catch(() => {});
    }
  }, [activeTab, verifyMethod, stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    if (!user) return;
    setVerifyForm((prev) => ({
      ...prev,
      name: prev.name || user.name || '',
      role: user.role || prev.role || 'Học sinh THPT',
      school: prev.school || user.school || '',
      contact: prev.contact || user.contact || ''
    }));
  }, [user]);

  useEffect(() => {
    if (!verifyForm.studentCardFile) {
      setCardPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(verifyForm.studentCardFile);
    setCardPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [verifyForm.studentCardFile]);

  function switchTab(nextTab) {
    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', nextTab);
    setSearchParams(nextParams, { replace: true });
  }

  async function startCamera() {
    if (!cardPreviewUrl) {
      setFaceFeedback('Vui lòng tải ảnh thẻ HSSV lên trước khi bật camera đối chiếu.');
      return;
    }
    setFaceFeedback('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setFaceFeedback('Không truy cập được webcam. Bạn có thể dùng nút "Tải ảnh chân dung" bên dưới để đối chiếu.');
    }
  }

  async function handleCaptureAndMatch() {
    if (!videoRef.current || !cardPreviewUrl || matchingFace) return;
    setMatchingFace(true);
    setFaceFeedback('Đang phân tích đặc trưng khuôn mặt trên thẻ HSSV và camera...');
    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const snapshotUrl = canvas.toDataURL('image/jpeg', 0.9);

      const result = await compareCardAndLiveFace(cardPreviewUrl, canvas);
      setSelfiePreviewUrl(snapshotUrl);
      setVerifyForm((prev) => ({
        ...prev,
        faceMatched: result.matched,
        faceSimilarity: result.similarity
      }));

      if (result.matched) {
        setFaceFeedback(`Khớp khuôn mặt với ảnh thẻ HSSV (độ tương đồng ${result.similarity}%).`);
        stopCamera();
      } else {
        setFaceFeedback(`Độ tương đồng chưa đạt (${result.similarity}%). Hãy điều chỉnh ánh sáng, nhìn thẳng và chụp lại.`);
      }
    } catch (err) {
      setVerifyForm((prev) => ({ ...prev, faceMatched: false, faceSimilarity: null }));
      setFaceFeedback(err.message || 'Lỗi khi đối chiếu khuôn mặt.');
    } finally {
      setMatchingFace(false);
    }
  }

  async function handleFallbackSelfieUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !cardPreviewUrl) return;
    const valid = validateImageFile(file);
    if (!valid.ok) {
      setFaceFeedback(valid.error);
      return;
    }
    setMatchingFace(true);
    setFaceFeedback('Đang đối chiếu ảnh chân dung với thẻ HSSV...');
    const objectUrl = URL.createObjectURL(file);
    try {
      const result = await compareCardAndLiveFace(cardPreviewUrl, objectUrl);
      setSelfiePreviewUrl(objectUrl);
      setVerifyForm((prev) => ({
        ...prev,
        faceMatched: result.matched,
        faceSimilarity: result.similarity
      }));
      setFaceFeedback(
        result.matched
          ? `Khớp khuôn mặt với ảnh thẻ HSSV (độ tương đồng ${result.similarity}%).`
          : `Độ tương đồng chưa đạt (${result.similarity}%). Vui lòng chọn ảnh rõ mặt hơn.`
      );
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setVerifyForm((prev) => ({ ...prev, faceMatched: false, faceSimilarity: null }));
      setFaceFeedback(err.message || 'Không thể đối chiếu ảnh chân dung.');
    } finally {
      setMatchingFace(false);
      e.target.value = '';
    }
  }

  function handleBasicSubmit(e) {
    e.preventDefault();
    try {
      const res = handleRegisterBasicAccount(basicForm);
      if (onNotify) onNotify(res.message);
      setVerifyForm((prev) => ({
        ...prev,
        name: res.user.name,
        role: res.user.role,
        school: res.user.school,
        contact: res.user.contact
      }));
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

  const isEduEmail =
    /\.edu(\.[a-z]{2})?$/i.test(verifyForm.contact.trim()) ||
    verifyForm.contact.trim().toLowerCase().endsWith('.edu.vn');
  const hasCardAndFace = Boolean(verifyForm.studentCardFile) && Boolean(verifyForm.faceMatched);
  const readyToVerifyNow =
    Boolean(verifyForm.school.trim() && verifyForm.contact.trim()) &&
    ((verifyMethod === 'edu_email' && isEduEmail) ||
      (verifyMethod === 'card_and_face' && (hasCardAndFace || isEduEmail)) ||
      (verifyMethod === 'student_card' && isEduEmail));

  async function handleVerifySubmit(e) {
    e.preventDefault();
    if (verifyMethod === 'edu_email' && !isEduEmail) {
      if (onNotify) onNotify('Vui lòng nhập email có đuôi .edu hoặc .edu.vn');
      return;
    }
    if (verifyMethod === 'student_card' && !verifyForm.studentCardFile) {
      if (onNotify) onNotify('Vui lòng tải lên ảnh thẻ HSSV');
      return;
    }
    setSubmitting(true);
    try {
      const res = await handleVerifyStudent({
        ...verifyForm,
        verifiedMethod: verifyMethod,
        faceMatched: verifyMethod === 'card_and_face' ? verifyForm.faceMatched : false,
        studentCardFile: verifyMethod === 'edu_email' ? null : verifyForm.studentCardFile
      });
      if (onNotify) onNotify(res.message || 'Đã cập nhật xác thực HSSV');
      if (res.user?.verified) { 
        navigate(redirectPath || '/profile');
      }
    } catch (err) {
      if (onNotify) onNotify(err.message || 'Lỗi xác thực HSSV');
    } finally {
      setSubmitting(false);
    }
  }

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
            <span>Xem hồ sơ cá nhân</span>
          </Link>
        )}
      </div>

      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-lg sm:text-xl font-medium tracking-[-0.015em] text-ink">
              Tài khoản &amp; Xác thực nội khu HSSV
            </h1>
            <p className="text-xs sm:text-sm text-secondary max-w-2xl">
              Tách bạch giữa tài khoản cơ bản (xem và mua đơn tối đa{' '}
              <span className="font-mono tabular-nums font-medium text-ink">
                {unverifiedOrderLimit.toLocaleString('vi-VN')}₫
              </span>
              ) với xác thực HSSV chính chủ (mở khóa đăng bán và giao dịch không giới hạn).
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
                {user.name} · {user.verified ? 'Đã xác thực HSSV' : 'Chưa xác thực HSSV'}
              </span>
            </div>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Luồng tài khoản và xác thực HSSV"
          className="grid grid-cols-2 gap-2 rounded-xl border border-borderSubtle bg-surfaceAlt/70 p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'account'}
            onClick={() => switchTab('account')}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'account'
                ? 'bg-surface text-ink shadow-[var(--shadow-sm)] border border-borderSubtle'
                : 'text-secondary hover:text-ink'
            }`}
          >
            <LogIn className="h-4 w-4" strokeWidth={1.6} />
            <span>Đăng nhập / Đăng ký nhanh</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'verify'}
            onClick={() => switchTab('verify')}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'verify'
                ? 'bg-surface text-ink shadow-[var(--shadow-sm)] border border-borderSubtle'
                : 'text-secondary hover:text-ink'
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-positive" strokeWidth={1.6} />
            <span>Xác thực HSSV (eKYC nội khu)</span>
          </button>
        </div>
      </section>

      {activeTab === 'account' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-5 rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4 shadow-[var(--shadow-sm)]">
            <div className="space-y-1">
              <h2 className="text-sm font-medium text-ink">Đăng nhập nhanh bằng tài khoản mẫu</h2>
              <p className="text-xs text-muted">
                Chọn một hồ sơ có sẵn để trải nghiệm đầy đủ vai trò Người mua, Người bán &amp; KnosPay.
              </p>
            </div>

            <div className="space-y-2.5">
              {demoUsers.map((demo, idx) => {
                const isActive = user?.id === demo.id;
                const Icon = idx === 0 ? UserCheck : GraduationCap;
                return (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => handleSelectDemo(demo)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                      isActive
                        ? 'border-positive/40 bg-positiveSoft/70'
                        : 'border-borderSubtle bg-surfaceAlt/50 hover:border-borderStrong'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-borderSubtle bg-surface text-ink">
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

              <button
                type="button"
                onClick={() => handleSelectDemo(null)}
                className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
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
                      <div className="text-xs font-medium text-ink">Chế độ Khách (chưa xác thực)</div>
                      <div className="text-[11px] text-muted">
                        Chỉ xem tin &amp; mua đơn &le; {unverifiedOrderLimit.toLocaleString('vi-VN')}₫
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
            </div>

            {user && (
              <button
                type="button"
                onClick={() => {
                  logoutUser();
                  if (onNotify) onNotify('Đã đăng xuất tài khoản hiện tại');
                }}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-borderSubtle text-xs font-medium text-secondary hover:border-danger/40 hover:text-danger transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Đăng xuất về chế độ Khách</span>
              </button>
            )}
          </section>

          <form
            onSubmit={handleBasicSubmit}
            className="lg:col-span-7 rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4 shadow-[var(--shadow-sm)] text-xs"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-accent" strokeWidth={1.6} />
              <div>
                <h2 className="text-sm font-medium text-ink">Tạo tài khoản cơ bản mới</h2>
                <p className="text-[11px] text-muted">
                  Dùng để lưu danh sách tim, đặt đơn giá trị thấp &le; {unverifiedOrderLimit.toLocaleString('vi-VN')}₫. Nâng cấp xác thực HSSV bất kỳ lúc nào.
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

            <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3 text-[11px] text-secondary space-y-1">
              <div className="font-medium text-ink">Muốn đăng bán đồ 2hand, dịch vụ hoặc DIY ngay?</div>
              <div>
                Hãy chuyển sang tab{' '}
                <button
                  type="button"
                  onClick={() => switchTab('verify')}
                  className="font-medium text-accent hover:underline"
                >
                  Xác thực HSSV (eKYC nội khu)
                </button>{' '}
                để mở khóa đầy đủ quyền người bán.
              </div>
            </div>

            <button
              type="submit"
              className="h-10 w-full rounded-lg bg-accent font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
            >
              Tạo tài khoản cơ bản &amp; tiếp tục
            </button>
          </form>
        </div>
      ) : (
        <form
          onSubmit={handleVerifySubmit}
          className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 space-y-5 shadow-[var(--shadow-sm)] text-xs"
        >
          <div className="space-y-2">
            <div className="font-medium text-ink">Chọn phương thức xác thực nội khu HSSV</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {VERIFY_METHODS.map((method) => {
                const Icon = method.icon;
                const selected = verifyMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => {
                      setVerifyMethod(method.id);
                      if (method.id !== 'card_and_face') stopCamera();
                    }}
                    className={`text-left rounded-xl border p-3.5 space-y-1.5 transition-colors ${
                      selected
                        ? 'border-accent bg-accentSoft/60'
                        : 'border-borderSubtle bg-surfaceAlt/50 hover:border-borderStrong'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon className={`h-4 w-4 ${selected ? 'text-accent' : 'text-secondary'}`} strokeWidth={1.6} />
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          method.id === 'student_card'
                            ? 'bg-warningSoft text-warning'
                            : 'bg-positiveSoft text-positive'
                        }`}
                      >
                        {method.badge}
                      </span>
                    </div>
                    <div className="font-medium text-ink">{method.title}</div>
                    <p className="text-[11px] text-muted leading-relaxed">{method.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-secondary mb-1">Họ và tên hiển thị *</label>
              <input
                required
                value={verifyForm.name}
                onChange={(e) => setVerifyForm({ ...verifyForm, name: e.target.value })}
                placeholder="VD: Nguyễn Minh Quân"
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>
            <div>
              <label className="block font-medium text-secondary mb-1">Bậc học</label>
              <select
                value={verifyForm.role}
                onChange={(e) => setVerifyForm({ ...verifyForm, role: e.target.value })}
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink"
              >
                <option value="Học sinh THPT">Học sinh THPT</option>
                <option value="Sinh viên ĐH-CĐ">Sinh viên ĐH-CĐ</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-secondary mb-1">Trường THPT / Đại học *</label>
              <input
                required
                value={verifyForm.school}
                onChange={(e) => setVerifyForm({ ...verifyForm, school: e.target.value })}
                placeholder="VD: THPT Tùng Thiện / ĐH Bách Khoa Hà Nội"
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>
            <div>
              <label className="block font-medium text-secondary mb-1">
                {verifyMethod === 'edu_email' ? 'Email trường (.edu / .edu.vn) *' : 'Email trường hoặc SĐT/Zalo *'}
              </label>
              <input
                required
                value={verifyForm.contact}
                onChange={(e) => setVerifyForm({ ...verifyForm, contact: e.target.value })}
                placeholder={verifyMethod === 'edu_email' ? 'VD: ten.sv@hust.edu.vn' : 'VD: ten@edu.vn hoặc SĐT/Zalo'}
                className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>
          </div>

          {verifyMethod !== 'edu_email' && (
            <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 space-y-3.5">
              <div className="space-y-2">
                <label className="block font-medium text-ink">
                  1. Tải ảnh thẻ học sinh / sinh viên (JPG, PNG, WEBP, GIF, tối đa 5MB)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    const check = validateImageFile(file);
                    if (!check.ok) {
                      setCardFileError(check.error);
                      setVerifyForm((prev) => ({
                        ...prev,
                        studentCardFile: null,
                        faceMatched: false,
                        faceSimilarity: null
                      }));
                      setSelfiePreviewUrl('');
                      setFaceFeedback('');
                      e.target.value = '';
                      if (onNotify) onNotify(check.error);
                      return;
                    }
                    setCardFileError('');
                    stopCamera();
                    setSelfiePreviewUrl('');
                    setFaceFeedback('');
                    setVerifyForm((prev) => ({
                      ...prev,
                      studentCardFile: file,
                      faceMatched: false,
                      faceSimilarity: null
                    }));
                  }}
                  className="w-full text-xs text-muted"
                />
                {cardFileError && <p className="text-xs font-medium text-danger">{cardFileError}</p>}
                {cardPreviewUrl && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-borderSubtle bg-surface p-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={cardPreviewUrl}
                        alt="Xem trước thẻ HSSV"
                        className="h-12 w-16 shrink-0 rounded-md object-cover border border-borderSubtle"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-ink">{verifyForm.studentCardFile?.name}</div>
                        <div className="font-mono text-[11px] tabular-nums text-muted">
                          {((verifyForm.studentCardFile?.size || 0) / 1024).toFixed(0)} KB · Hợp lệ
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setSelfiePreviewUrl('');
                        setFaceFeedback('');
                        setVerifyForm((prev) => ({
                          ...prev,
                          studentCardFile: null,
                          faceMatched: false,
                          faceSimilarity: null
                        }));
                      }}
                      className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-muted hover:text-danger"
                    >
                      Bỏ ảnh
                    </button>
                  </div>
                )}
              </div>

              {verifyMethod === 'card_and_face' && (
                <div className="pt-3 border-t border-borderSubtle space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">2. Đối chiếu khuôn mặt qua camera với ảnh thẻ</span>
                    {verifyForm.faceSimilarity !== null && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                          verifyForm.faceMatched
                            ? 'bg-positiveSoft text-positive'
                            : 'bg-warningSoft text-warning'
                        }`}
                      >
                        {verifyForm.faceMatched
                          ? `Khớp ${verifyForm.faceSimilarity}%`
                          : `Chưa đạt (${verifyForm.faceSimilarity}%)`}
                      </span>
                    )}
                  </div>

                  {(cardPreviewUrl || selfiePreviewUrl) && (
                    <div className="grid grid-cols-2 gap-3 max-w-md">
                      <div className="space-y-1">
                        <div className="text-[11px] text-muted">Ảnh thẻ HSSV</div>
                        <div className="aspect-[4/3] overflow-hidden rounded-lg border border-borderSubtle bg-surface">
                          {cardPreviewUrl ? (
                            <img src={cardPreviewUrl} alt="Xem trước thẻ HSSV" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[11px] text-muted">Chưa tải thẻ</div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] text-muted">Ảnh chân dung đối chiếu</div>
                        <div className="aspect-[4/3] overflow-hidden rounded-lg border border-borderSubtle bg-surface">
                          {selfiePreviewUrl ? (
                            <img src={selfiePreviewUrl} alt="Ảnh chân dung đối chiếu" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[11px] text-muted">Chưa chụp</div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {cameraOpen && (
                    <div className="space-y-2 max-w-md">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-borderStrong bg-black">
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          className="h-full w-full object-cover -scale-x-100"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleCaptureAndMatch}
                          disabled={matchingFace}
                          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accentHover disabled:opacity-60"
                        >
                          <Camera className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>{matchingFace ? 'Đang đối chiếu...' : 'Chụp & đối chiếu ngay'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="inline-flex h-9 items-center rounded-lg border border-borderSubtle bg-surface px-3 text-xs text-secondary hover:text-ink"
                        >
                          Đóng camera
                        </button>
                      </div>
                    </div>
                  )}

                  {!cameraOpen && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={startCamera}
                        disabled={!cardPreviewUrl || matchingFace}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-borderStrong bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surfaceAlt disabled:opacity-50"
                      >
                        {verifyForm.faceMatched ? (
                          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
                        ) : (
                          <Camera className="h-3.5 w-3.5" strokeWidth={1.6} />
                        )}
                        <span>{verifyForm.faceMatched ? 'Chụp đối chiếu lại' : 'Bật camera đối chiếu'}</span>
                      </button>

                      <label
                        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3.5 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink ${
                          !cardPreviewUrl || matchingFace ? 'pointer-events-none opacity-50' : ''
                        }`}
                      >
                        <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>Tải ảnh chân dung</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          capture="user"
                          onChange={handleFallbackSelfieUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {faceFeedback && (
                    <p className={`text-xs leading-relaxed ${verifyForm.faceMatched ? 'text-positive' : 'text-warning'}`}>
                      {faceFeedback}
                    </p>
                  )}

                  <p className="text-[11px] text-muted">
                    Trích xuất đặc trưng khuôn mặt 128 chiều trực tiếp trên trình duyệt; ảnh webcam không lưu lên máy chủ.
                  </p>
                </div>
              )}
            </div>
          )}

          <div
            className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-xs font-medium ${
              readyToVerifyNow
                ? 'border-positive/30 bg-positiveSoft text-positive'
                : 'border-warning/30 bg-warningSoft text-warning'
            }`}
          >
            {readyToVerifyNow && <Check className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.6} />}
            <span>
              {readyToVerifyNow
                ? `Đủ điều kiện duyệt ngay (${isEduEmail ? 'Email .edu/.edu.vn hợp lệ' : 'Đã đối chiếu thẻ HSSV và khuôn mặt'}).`
                : verifyMethod === 'student_card'
                  ? 'Hồ sơ chỉ có ảnh thẻ sẽ ở trạng thái chờ duyệt. Chọn "Thẻ HSSV + Đối chiếu khuôn mặt" hoặc dùng email .edu/.edu.vn để mở khóa ngay.'
                  : 'Hãy nhập email đuôi .edu / .edu.vn hoặc tải ảnh thẻ HSSV kèm đối chiếu khuôn mặt để xác thực tức thì.'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => switchTab('account')}
              className="inline-flex h-9 items-center rounded-lg border border-borderSubtle px-3.5 text-xs font-medium text-secondary hover:text-ink"
            >
              Chuyển sang đăng nhập nhanh
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-lg bg-accent px-5 font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-60"
            >
              {submitting ? 'Đang xác thực...' : 'Hoàn tất xác thực HSSV'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
