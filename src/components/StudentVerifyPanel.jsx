import { useCallback, useEffect, useRef, useState } from'react';
import { Link } from'react-router-dom';
import {
  BadgeCheck,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload
} from'lucide-react';
import { useStore } from'../context/StoreContext';
import { FieldError } from'./FieldError';
import { compareCardAndLiveFace, ensureFaceModelsLoaded } from'../utils/faceMatcher';

const ALLOWED_IMAGE_TYPES = ['image/jpeg','image/png','image/webp','image/gif'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function validateImageFile(file) {
  if (!file) return { ok: true, error: ''};
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: 'Chỉ chấp nhận tệp ảnh JPG, PNG, WEBP hoặc GIF'};
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return { ok: false, error: 'Ảnh tải lên vượt quá giới hạn 5MB'};
  }
  return { ok: true, error: ''};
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

const VERIFY_METHOD_LABELS = {
  edu_email: 'Email học đường (.edu / .edu.vn)',
  card_and_face: 'Thẻ HSSV & Đối chiếu khuôn mặt',
  student_card: 'Thẻ HSSV',
  pending_review: 'Đang chờ duyệt thẻ HSSV',
  none: 'Chưa xác thực'
};

export default function StudentVerifyPanel({ defaultExpanded = false, onVerified, onNotify }) {
  const { user, unverifiedOrderLimit, handleVerifyStudent, handleSendEduOtp, handleVerifyEduOtp } = useStore();

  const [expanded, setExpanded] = useState(() => defaultExpanded || !user?.verified);
  const [verifyMethod, setVerifyMethod] = useState('card_and_face');
  const [verifyForm, setVerifyForm] = useState({
    name: user?.name ||'',
    role: user?.role ||'Học sinh THPT',
    school: user?.school ||'',
    contact: user?.contact ||'',
    faceMatched: Boolean(user?.verified),
    faceSimilarity: user?.faceSimilarity ?? (user?.verified ? 92 : null),
    studentCardFile: null
  });

  const [cardPreviewUrl, setCardPreviewUrl] = useState('');
  const [cardFileError, setCardFileError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [otpSentEmail, setOtpSentEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpDemoCode, setOtpDemoCode] = useState('');
  const [otpDemoMode, setOtpDemoMode] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpStatusText, setOtpStatusText] = useState('');

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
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
    if (defaultExpanded) {
      setExpanded(true);
    }
  }, [defaultExpanded]);

  useEffect(() => {
    if (!expanded) {
      stopCamera();
      return;
    }
    if (verifyMethod ==='card_and_face') {
      ensureFaceModelsLoaded().catch(() => {});
    }
  }, [expanded, verifyMethod, stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    if (!user) return;
    setVerifyForm((prev) => ({
      ...prev,
      name: user.name || prev.name ||'',
      role: user.role || prev.role ||'Học sinh THPT',
      school: user.school || prev.school ||'',
      contact: user.contact || prev.contact ||''
    }));
    if (user.verified && !defaultExpanded) {
      setExpanded(false);
    }
  }, [user, defaultExpanded]);

  useEffect(() => {
    if (!verifyForm.studentCardFile) {
      setCardPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(verifyForm.studentCardFile);
    setCardPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [verifyForm.studentCardFile]);

  useEffect(() => {
    if (!selfiePreviewUrl || !selfiePreviewUrl.startsWith('blob:')) return;
    return () => URL.revokeObjectURL(selfiePreviewUrl);
  }, [selfiePreviewUrl]);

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
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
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
      setFaceFeedback(err.message ||'Lỗi khi đối chiếu khuôn mặt.');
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
          ?`Khớp khuôn mặt với ảnh thẻ HSSV (độ tương đồng ${result.similarity}%).`
          :`Độ tương đồng chưa đạt (${result.similarity}%). Vui lòng chọn ảnh rõ mặt hơn.`
      );
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setVerifyForm((prev) => ({ ...prev, faceMatched: false, faceSimilarity: null }));
      setFaceFeedback(err.message ||'Không thể đối chiếu ảnh chân dung.');
    } finally {
      setMatchingFace(false);
      e.target.value ='';
    }
  }

  const cleanContactEmail = verifyForm.contact.trim().toLowerCase();
  const isEduEmail = /^[^\s@]+@[^\s@]+\.edu(\.[a-z]{2})?$/i.test(cleanContactEmail);
  const isOtpSentForCurrentEmail = Boolean(otpSentEmail && otpSentEmail === cleanContactEmail);
  const hasValidOtpInput = isOtpSentForCurrentEmail && /^\d{6}$/.test(otpCode.trim());
  const hasCardAndFace = Boolean(verifyForm.studentCardFile) && Boolean(verifyForm.faceMatched);
  const readyToVerifyNow =
    Boolean(verifyForm.school.trim() && verifyForm.contact.trim()) &&
    ((verifyMethod === 'edu_email' && isEduEmail && hasValidOtpInput) ||
      (verifyMethod === 'card_and_face' && hasCardAndFace));

  async function handleRequestOtp() {
    if (!isEduEmail) {
      setFieldErrors((prev) => ({ ...prev, contact: 'Email phải hợp lệ và có đuôi .edu hoặc .edu.vn.' }));
      return;
    }
    if (otpSending || otpCooldown > 0) return;
    setFieldErrors((prev) => ({ ...prev, contact: '', otp: '' }));
    setOtpSending(true);
    try {
      const res = await handleSendEduOtp({ email: cleanContactEmail });
      setOtpSentEmail(cleanContactEmail);
      setOtpCode('');
      setOtpDemoMode(Boolean(res?.demoMode));
      setOtpDemoCode(res?.demoOtp || '');
      setOtpCooldown(Number.isFinite(Number(res?.cooldownSeconds)) ? Math.max(0, Number(res.cooldownSeconds)) : 30);
      setOtpStatusText(res?.message || `Đã gửi mã OTP 6 số tới ${cleanContactEmail}.`);
      if (onNotify) onNotify(res?.message || 'Đã gửi mã OTP xác thực email trường');
    } catch (err) {
      const msg = err.message || 'Không thể gửi mã OTP.';
      setFieldErrors((prev) => ({ ...prev, otp: msg }));
      if (onNotify) onNotify(msg);
    } finally {
      setOtpSending(false);
    }
  }

  async function handleVerifySubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    if (verifyForm.name.trim().length < 2) {
      nextErrors.name = 'Vui lòng nhập họ và tên hiển thị (tối thiểu 2 ký tự).';
    }
    if (verifyForm.school.trim().length < 2) {
      nextErrors.school = 'Vui lòng nhập tên trường THPT / Đại học.';
    }
    if (!verifyForm.contact.trim()) {
      nextErrors.contact = verifyMethod === 'edu_email' ? 'Vui lòng nhập email trường (.edu / .edu.vn).' : 'Vui lòng nhập email trường hoặc SĐT/Zalo.';
    } else if (verifyMethod === 'edu_email' && !isEduEmail) {
      nextErrors.contact = 'Email phải hợp lệ và có đuôi .edu hoặc .edu.vn.';
    }
    if (verifyMethod === 'edu_email' && Object.keys(nextErrors).length === 0) {
      if (!isOtpSentForCurrentEmail) {
        await handleRequestOtp();
        return;
      }
      if (!/^\d{6}$/.test(otpCode.trim())) {
        setFieldErrors({ otp: 'Vui lòng nhập đủ mã OTP gồm 6 chữ số.' });
        return;
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    if ((verifyMethod === 'student_card' || verifyMethod === 'card_and_face') && !verifyForm.studentCardFile) {
      setCardFileError('Vui lòng tải lên ảnh thẻ HSSV trước khi gửi xác thực.');
      if (onNotify) onNotify('Vui lòng tải lên ảnh thẻ HSSV trước khi gửi xác thực');
      return;
    }
    setSubmitting(true);
    try {
      let res;
      if (verifyMethod === 'edu_email') {
        res = await handleVerifyEduOtp({
          email: cleanContactEmail,
          code: otpCode.trim(),
          name: verifyForm.name.trim(),
          role: verifyForm.role,
          school: verifyForm.school.trim()
        });
      } else {
        res = await handleVerifyStudent({
          ...verifyForm,
          verifiedMethod: verifyMethod,
          faceMatched: verifyMethod === 'card_and_face' ? verifyForm.faceMatched : false,
          studentCardFile: verifyForm.studentCardFile
        });
      }
      if (onNotify) onNotify(res.message || 'Đã cập nhật xác thực HSSV');
      if (res.user?.verified) {
        setOtpSentEmail('');
        setOtpCode('');
        setOtpDemoCode('');
        setExpanded(false);
        if (onVerified) onVerified(res.user);
      }
    } catch (err) {
      const msg = err.message || 'Lỗi xác thực HSSV';
      if (verifyMethod === 'edu_email') {
        setFieldErrors((prev) => ({ ...prev, otp: msg }));
      }
      if (onNotify) onNotify(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="profile-verify"
      className="scroll-mt-20 rounded-2xl bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-sm)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck
              className={`h-4 w-4 shrink-0 ${user?.verified ? 'text-positive' : 'text-accent'}`}
              strokeWidth={1.7}
            />
            <h2 className="text-base font-medium text-ink">Xác thực tài khoản HSSV (eKYC nội khu)</h2>
            {user?.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-positiveSoft px-2.5 py-0.5 text-[11px] font-medium text-positive">
                <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
                Đã xác thực
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-warningSoft px-2.5 py-0.5 text-[11px] font-medium text-warning">
                <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.7} />
                Chưa xác thực
              </span>
            )}
          </div>
          <p className="text-xs text-secondary max-w-2xl leading-relaxed">
            {user?.verified
              ?`Tài khoản đã mở khóa đăng bán và giao dịch không giới hạn qua ${VERIFY_METHOD_LABELS[user.verifiedMethod] ||'xác thực HSSV'}.`
              :`Tài khoản chưa xác thực chỉ được mua đơn tối đa ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫ và chưa thể đăng bán. Hoàn tất xác thực ngay tại hồ sơ để mở khóa toàn bộ quyền.`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-surfaceAlt px-3 text-xs font-medium text-ink transition-colors"
        >
          <span>
            {expanded
              ? 'Thu gọn biểu mẫu'
              : user?.verified
                ? 'Cập nhật / xác thực lại'
                : 'Mở biểu mẫu xác thực'}
          </span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5 text-secondary" strokeWidth={1.7} />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-secondary" strokeWidth={1.7} />
          )}
        </button>
      </div>

      {!user && (
        <div className="rounded-xl bg-surfaceAlt/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-secondary">
          <span>Bạn chưa đăng nhập tài khoản. Có thể đăng nhập trước hoặc điền trực tiếp biểu mẫu dưới đây để xác thực HSSV ngay.</span>
          <Link
            to="/auth"
            className="font-medium text-accent hover:underline shrink-0"
          >
            Đi tới Đăng nhập / Đăng ký →
          </Link>
        </div>
      )}

      {expanded && (
        <form noValidate onSubmit={handleVerifySubmit} className="space-y-5 pt-2 text-xs">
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
                      if (method.id !=='card_and_face') stopCamera();
                    }}
                    className={`btn-multiline whitespace-normal text-left rounded-xl p-3.5 space-y-1.5 transition-colors flex flex-col items-start ${
                      selected
                        ? 'bg-accentSoft/60'
                        : 'bg-surfaceAlt/50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <Icon className={`h-4 w-4 shrink-0 ${selected ? 'text-accent' : 'text-secondary'}`} strokeWidth={1.6} />
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          method.id ==='student_card'
                            ? 'bg-warningSoft text-warning'
                            : 'bg-positiveSoft text-positive'
                        }`}
                      >
                        {method.badge}
                      </span>
                    </div>
                    <div className="font-medium text-ink leading-snug">{method.title}</div>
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
                aria-invalid={Boolean(fieldErrors.name)}
                value={verifyForm.name}
                onChange={(e) => {
                  setVerifyForm({ ...verifyForm, name: e.target.value });
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
                placeholder="VD: Nguyễn Minh Quân"
                className={`h-9 w-full rounded-lg px-3 text-ink placeholder:text-muted focus:outline-none transition-colors ${fieldErrors.name ? 'bg-[#E05252]/[0.06] ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : 'bg-surfaceAlt'}`}
              />
              <FieldError message={fieldErrors.name} />
            </div>
            <div>
              <label className="block font-medium text-secondary mb-1">Bậc học</label>
              <select
                value={verifyForm.role}
                onChange={(e) => setVerifyForm({ ...verifyForm, role: e.target.value })}
                className="h-9 w-full rounded-lg bg-surfaceAlt px-3 text-ink"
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
                aria-invalid={Boolean(fieldErrors.school)}
                value={verifyForm.school}
                onChange={(e) => {
                  setVerifyForm({ ...verifyForm, school: e.target.value });
                  if (fieldErrors.school) setFieldErrors((prev) => ({ ...prev, school: '' }));
                }}
                placeholder="VD: THPT Tùng Thiện / ĐH Bách Khoa Hà Nội"
                className={`h-9 w-full rounded-lg px-3 text-ink placeholder:text-muted focus:outline-none transition-colors ${fieldErrors.school ? 'bg-[#E05252]/[0.06] ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : 'bg-surfaceAlt'}`}
              />
              <FieldError message={fieldErrors.school} />
            </div>
            <div>
              <label className="block font-medium text-secondary mb-1">
                {verifyMethod ==='edu_email'? 'Email trường (.edu / .edu.vn) *' : 'Email trường hoặc SĐT/Zalo *'}
              </label>
              <input
                aria-invalid={Boolean(fieldErrors.contact)}
                value={verifyForm.contact}
                onChange={(e) => {
                  setVerifyForm({ ...verifyForm, contact: e.target.value });
                  if (fieldErrors.contact) setFieldErrors((prev) => ({ ...prev, contact: '' }));
                }}
                placeholder={verifyMethod ==='edu_email'? 'VD: ten.sv@hust.edu.vn' : 'VD: ten@edu.vn hoặc SĐT/Zalo'}
                className={`h-9 w-full rounded-lg px-3 text-ink placeholder:text-muted focus:outline-none transition-colors ${fieldErrors.contact ? 'bg-[#E05252]/[0.06] ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : 'bg-surfaceAlt'}`}
              />
              <FieldError message={fieldErrors.contact} />
            </div>
          </div>

          {verifyMethod === 'edu_email' && (
            <div className="rounded-xl bg-surfaceAlt/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="font-medium text-ink">Xác thực chính chủ qua mã OTP 6 chữ số</div>
                  <p className="text-[11px] text-muted">
                    Hệ thống gửi mã OTP hiệu lực 5 phút tới email trường để xác nhận bạn sở hữu hộp thư .edu / .edu.vn.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={!isEduEmail || otpSending || otpCooldown > 0}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-medium text-canvas hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  <Mail className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>
                    {otpSending
                      ? 'Đang gửi...'
                      : otpCooldown > 0
                        ? `Gửi lại (${otpCooldown}s)`
                        : isOtpSentForCurrentEmail
                          ? 'Gửi lại mã OTP'
                          : 'Gửi mã OTP'}
                  </span>
                </button>
              </div>

              {isOtpSentForCurrentEmail && (
                <div className="space-y-2.5 pt-1">
                  {otpStatusText && (
                    <p className="text-[11px] text-secondary">{otpStatusText}</p>
                  )}
                  {otpDemoMode && otpDemoCode && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warningSoft px-3 py-2 text-xs text-warning">
                      <span>
                        <strong>Chế độ Demo OTP:</strong> Mã xác thực của bạn là{' '}
                        <span className="font-mono font-bold tracking-widest text-ink">{otpDemoCode}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpCode(otpDemoCode);
                          setFieldErrors((prev) => ({ ...prev, otp: '' }));
                        }}
                        className="rounded-md bg-surface px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-surfaceAlt transition-colors"
                      >
                        Điền nhanh mã
                      </button>
                    </div>
                  )}
                  <div className="max-w-xs">
                    <label className="block font-medium text-secondary mb-1">Nhập mã OTP 6 chữ số *</label>
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      aria-invalid={Boolean(fieldErrors.otp)}
                      value={otpCode}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setOtpCode(digits);
                        if (fieldErrors.otp) setFieldErrors((prev) => ({ ...prev, otp: '' }));
                      }}
                      placeholder="Nhập 6 chữ số (VD: 482910)"
                      className={`h-10 w-full rounded-lg px-3 font-mono text-sm tracking-[0.25em] text-ink placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:text-muted focus:outline-none transition-colors ${fieldErrors.otp ? 'bg-[#E05252]/[0.06] ring-1 ring-[#E05252] dark:ring-[#F57B7B]' : 'bg-surface ring-1 ring-black/10 dark:ring-white/10'}`}
                    />
                    <FieldError message={fieldErrors.otp} />
                  </div>
                </div>
              )}
            </div>
          )}

          {verifyMethod !=='edu_email'&& (
            <div className="rounded-xl bg-surfaceAlt/60 p-4 space-y-3.5">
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
                      e.target.value ='';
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
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-surface p-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={cardPreviewUrl}
                        alt="Xem trước thẻ HSSV"
                        className="h-12 w-16 shrink-0 rounded-md object-cover"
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

              {verifyMethod ==='card_and_face'&& (
                <div className="pt-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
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
                          ?`Khớp ${verifyForm.faceSimilarity}%`
                          :`Chưa đạt (${verifyForm.faceSimilarity}%)`}
                      </span>
                    )}
                  </div>

                  {(cardPreviewUrl || selfiePreviewUrl) && (
                    <div className="grid grid-cols-2 gap-3 max-w-md">
                      <div className="space-y-1">
                        <div className="text-[11px] text-muted">Ảnh thẻ HSSV</div>
                        <div className="aspect-[4/3] overflow-hidden rounded-lg bg-surface">
                          {cardPreviewUrl ? (
                            <img src={cardPreviewUrl} alt="Xem trước thẻ HSSV" className="h-full w-full object-cover"/>
                          ) : (
                            <div className="flex h-full items-center justify-center text-[11px] text-muted">Chưa tải thẻ</div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[11px] text-muted">Ảnh chân dung đối chiếu</div>
                        <div className="aspect-[4/3] overflow-hidden rounded-lg bg-surface">
                          {selfiePreviewUrl ? (
                            <img src={selfiePreviewUrl} alt="Ảnh chân dung đối chiếu" className="h-full w-full object-cover"/>
                          ) : (
                            <div className="flex h-full items-center justify-center text-[11px] text-muted">Chưa chụp</div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {cameraOpen && (
                    <div className="space-y-2 max-w-md">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black">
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
                          className="inline-flex h-9 items-center rounded-lg bg-surface px-3 text-xs text-secondary hover:bg-accentSoft hover:text-ink transition-colors"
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
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surfaceAlt disabled:opacity-50"
                      >
                        {verifyForm.faceMatched ? (
                          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
                        ) : (
                          <Camera className="h-3.5 w-3.5" strokeWidth={1.6} />
                        )}
                        <span>{verifyForm.faceMatched ? 'Chụp đối chiếu lại' : 'Bật camera đối chiếu'}</span>
                      </button>

                      <label
                        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-surface px-3.5 text-xs font-medium text-secondary hover:text-ink ${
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
            className={`flex items-start gap-2 rounded-xl px-3.5 py-3 text-xs font-medium ${
              readyToVerifyNow
                ? 'bg-positiveSoft text-positive'
                : 'bg-warningSoft text-warning'
            }`}
          >
            {readyToVerifyNow && <Check className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.6} />}
            <span className="leading-relaxed">
              {readyToVerifyNow
                ? `Đủ điều kiện mở khóa tích xanh ngay (${verifyMethod === 'edu_email' ? 'Đã nhập mã OTP 6 số cho email .edu/.edu.vn' : 'Đã đối chiếu thẻ HSSV và khuôn mặt'}).`
                : verifyMethod === 'edu_email'
                  ? isOtpSentForCurrentEmail
                    ? 'Vui lòng nhập mã OTP 6 chữ số đã gửi tới email trường để hoàn tất xác thực.'
                    : 'Bấm "Gửi mã OTP" để nhận mã xác thực 6 số gửi tới email trường (.edu / .edu.vn).'
                  : verifyMethod === 'student_card'
                    ? 'Hồ sơ chỉ có ảnh thẻ sẽ ở trạng thái chờ duyệt. Chọn "Thẻ HSSV + Đối chiếu khuôn mặt" hoặc xác thực OTP email .edu/.edu.vn để mở khóa ngay.'
                    : 'Hãy tải ảnh thẻ HSSV kèm đối chiếu khuôn mặt, hoặc chuyển sang tab Email trường để xác thực bằng OTP.'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting || otpSending}
              className="h-10 rounded-lg bg-accent px-5 font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-60"
            >
              {submitting
                ? 'Đang xác thực...'
                : verifyMethod === 'edu_email' && !isOtpSentForCurrentEmail
                  ? 'Gửi mã OTP xác thực'
                  : 'Hoàn tất xác thực HSSV'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
