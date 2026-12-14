import { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldCheck, LogOut, Camera, X, Check, RefreshCw, Upload } from 'lucide-react';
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

const EMPTY_LISTING_FORM = {
  title: '',
  category: 'Sách & Đề Cương',
  type: '2hand',
  price: '',
  stock: '1',
  school: '',
  location: 'Cổng trường / KTX (0đ ship)',
  condition: 'Mới 95%',
  description: '',
  imageFile: null,
  usageDuration: 'Đã dùng 1 học kỳ',
  warrantyNote: 'Kiểm tra trực tiếp khi giao nhận',
  turnaround: '12 - 24 giờ',
  revisions: 'Miễn phí 2 vòng chỉnh sửa',
  deliveryFormat: 'File online / Gặp trực tiếp tại trường',
  leadTime: '1 - 2 ngày hoàn thiện',
  customizable: 'Có nhận làm theo mẫu',
  material: 'Nguyên liệu thủ công HSSV'
};

export function AuthVerifyModal({ open, onClose, onNotify }) {
  const { isMobile, user, handleVerifyStudent, logoutUser } = useStore();
  const [form, setForm] = useState({
    name: '',
    role: 'Học sinh THPT',
    school: '',
    contact: '',
    faceMatched: false,
    faceSimilarity: null,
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
    if (!open) {
      stopCamera();
      return;
    }
    setCardFileError('');
    setFaceFeedback('');
    setSelfiePreviewUrl('');
    ensureFaceModelsLoaded().catch(() => {});

    if (user) {
      setForm({
        name: user.name || '',
        role: user.role || 'Học sinh THPT',
        school: user.school || '',
        contact: user.contact || '',
        faceMatched: Boolean(user.verified),
        faceSimilarity: user.faceSimilarity ?? (user.verified ? 92 : null),
        studentCardFile: null
      });
    } else {
      setForm({
        name: '',
        role: 'Học sinh THPT',
        school: '',
        contact: '',
        faceMatched: false,
        faceSimilarity: null,
        studentCardFile: null
      });
    }
  }, [open, user, stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    if (!form.studentCardFile) {
      setCardPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(form.studentCardFile);
    setCardPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.studentCardFile]);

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
      setForm((prev) => ({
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
      setForm((prev) => ({ ...prev, faceMatched: false, faceSimilarity: null }));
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
      setForm((prev) => ({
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
      setForm((prev) => ({ ...prev, faceMatched: false, faceSimilarity: null }));
      setFaceFeedback(err.message || 'Không thể đối chiếu ảnh chân dung.');
    } finally {
      setMatchingFace(false);
      e.target.value = '';
    }
  }

  if (!open) return null;

  const isEduEmail = /\.edu(\.[a-z]{2})?$/i.test(form.contact.trim()) || form.contact.trim().toLowerCase().endsWith('.edu.vn');
  const hasCardAndFace = Boolean(form.studentCardFile) && Boolean(form.faceMatched);
  const readyToVerifyNow = Boolean(form.school.trim() && form.contact.trim()) && (isEduEmail || hasCardAndFace);

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await handleVerifyStudent(form);
      onClose();
      onNotify(res.message || 'Đã cập nhật xác thực HSSV');
    } catch (err) {
      onNotify(err.message || 'Lỗi xác thực HSSV');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-center bg-black/55 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        className={`w-full overflow-y-auto border border-borderSubtle bg-surface space-y-4 text-xs shadow-[var(--shadow-float)] ${
          isMobile
            ? 'animate-sheet-up max-h-[92dvh] rounded-t-2xl border-b-0 px-4 pt-2 pb-safe'
            : 'max-h-[90vh] max-w-md rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-borderStrong" aria-hidden="true" />
        )}
        <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-accent" strokeWidth={1.5} />
            <h2 className="text-base font-medium text-ink">Xác thực tài khoản HSSV</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3.5 text-xs text-secondary space-y-1">
          <div className="font-medium text-ink">Quyền lợi và giới hạn trên UniCo</div>
          <div>
            <span className="font-medium text-ink">Chưa xác thực:</span> Chỉ xem tin và mua đơn tối đa <span className="font-mono tabular-nums">200.000₫</span>, chưa thể đăng bán.
          </div>
          <div>
            <span className="font-medium text-ink">Đã xác thực (.edu/.edu.vn hoặc Thẻ HSSV):</span> Mở khóa đăng bán và mua không giới hạn.
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-secondary mb-1">Họ và tên / Tên hiển thị</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="VD: Nguyễn Minh Quân"
              className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
            />
          </div>
          <div>
            <label className="block font-medium text-secondary mb-1">Bậc học</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink"
            >
              <option value="Học sinh THPT">Học sinh THPT</option>
              <option value="Sinh viên ĐH-CĐ">Sinh viên ĐH-CĐ</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-medium text-secondary mb-1">Trường THPT / Đại học *</label>
          <input
            required
            value={form.school}
            onChange={(e) => setForm({ ...form, school: e.target.value })}
            placeholder="VD: THPT Tùng Thiện / ĐH Bách Khoa Hà Nội"
            className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
          />
        </div>

        <div>
          <label className="block font-medium text-secondary mb-1">Email trường (.edu / .edu.vn) hoặc SĐT *</label>
          <input
            required
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
            placeholder="VD: ten@edu.vn hoặc SĐT/Zalo"
            className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
          />
        </div>

        <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="block font-medium text-ink">1. Ảnh thẻ học sinh / sinh viên (JPG, PNG, WEBP, GIF, tối đa 5MB)</label>
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              const check = validateImageFile(file);
              if (!check.ok) {
                setCardFileError(check.error);
                setForm((prev) => ({
                  ...prev,
                  studentCardFile: null,
                  faceMatched: false,
                  faceSimilarity: null
                }));
                setSelfiePreviewUrl('');
                setFaceFeedback('');
                e.target.value = '';
                onNotify(check.error);
                return;
              }
              setCardFileError('');
              stopCamera();
              setSelfiePreviewUrl('');
              setFaceFeedback('');
              setForm((prev) => ({
                ...prev,
                studentCardFile: file,
                faceMatched: false,
                faceSimilarity: null
              }));
            }}
            className="w-full text-xs text-muted"
          />
          {cardFileError && (
            <p className="text-xs font-medium text-danger">{cardFileError}</p>
          )}
          {cardPreviewUrl && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-borderSubtle bg-surface p-2">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={cardPreviewUrl}
                  alt="Xem trước thẻ HSSV"
                  className="h-12 w-16 shrink-0 rounded-md object-cover border border-borderSubtle"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-ink">{form.studentCardFile?.name}</div>
                  <div className="font-mono text-[11px] tabular-nums text-muted">
                    {((form.studentCardFile?.size || 0) / 1024).toFixed(0)} KB · Hợp lệ
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setSelfiePreviewUrl('');
                  setFaceFeedback('');
                  setForm((prev) => ({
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

          <div className="pt-2.5 border-t border-borderSubtle space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-ink">2. Đối chiếu khuôn mặt qua webcam với ảnh thẻ</span>
              {form.faceSimilarity !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                    form.faceMatched
                      ? 'bg-positiveSoft text-positive'
                      : 'bg-warningSoft text-warning'
                  }`}
                >
                  {form.faceMatched ? `Khớp ${form.faceSimilarity}%` : `Chưa đạt (${form.faceSimilarity}%)`}
                </span>
              )}
            </div>

            {(cardPreviewUrl || selfiePreviewUrl) && (
              <div className="grid grid-cols-2 gap-2.5">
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
              <div className="space-y-2">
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
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accentHover disabled:opacity-60"
                  >
                    <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{matchingFace ? 'Đang đối chiếu...' : 'Chụp & đối chiếu ngay'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex h-8 items-center rounded-lg border border-borderSubtle bg-surface px-3 text-xs text-secondary hover:text-ink"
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
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderStrong bg-surface px-3 text-xs font-medium text-ink hover:bg-surfaceAlt disabled:opacity-50"
                >
                  {form.faceMatched ? <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} /> : <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />}
                  <span>{form.faceMatched ? 'Chụp đối chiếu lại' : 'Bật camera đối chiếu'}</span>
                </button>

                <label
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink ${
                    !cardPreviewUrl || matchingFace ? 'pointer-events-none opacity-50' : ''
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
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
              <p className={`text-[11px] leading-relaxed ${form.faceMatched ? 'text-positive' : 'text-warning'}`}>
                {faceFeedback}
              </p>
            )}

            <p className="text-[11px] text-muted">
              Xử lý trích xuất vector khuôn mặt 128 chiều trực tiếp trên trình duyệt; ảnh webcam không lưu lên máy chủ.
            </p>
          </div>
        </div>

        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium ${
            readyToVerifyNow
              ? 'border-positive/30 bg-positiveSoft text-positive'
              : 'border-warning/30 bg-warningSoft text-warning'
          }`}
        >
          {readyToVerifyNow && <Check className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />}
          <span>
            {readyToVerifyNow
              ? `Đủ điều kiện xác thực ngay (${isEduEmail ? 'Email .edu/.edu.vn hợp lệ' : 'Đã có ảnh thẻ HSSV và đối chiếu khuôn mặt'}).`
              : 'Chưa đủ điều kiện xác thực ngay: hãy nhập email đuôi .edu / .edu.vn hoặc tải ảnh thẻ HSSV kèm tích xác nhận đối chiếu khuôn mặt.'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {user ? (
            <button
              type="button"
              onClick={() => {
                logoutUser();
                onClose();
                onNotify('Đã đăng xuất tài khoản HSSV (chuyển về Khách chưa xác thực)');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-borderSubtle px-3 font-medium text-secondary hover:text-danger"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              Đăng xuất
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={submitting}
            className="h-9 rounded-lg bg-accent px-5 font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-60"
          >
            {submitting ? 'Đang xác thực' : 'Lưu và xác thực HSSV'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ListingFormModal({ open, editingItem, onClose, onOpenAuth, onNotify }) {
  const { isMobile, user, handleCreateListing, handleUpdateListing } = useStore();
  const [form, setForm] = useState(EMPTY_LISTING_FORM);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [imageFileError, setImageFileError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(editingItem?.id);

  useEffect(() => {
    if (!open) return;
    setImageFileError('');
    if (editingItem) {
      const d = editingItem.details || {};
      setForm({
        title: editingItem.title || '',
        category: editingItem.category || 'Đồ 2hand',
        type: editingItem.type || '2hand',
        price: String(editingItem.price || ''),
        stock: String(typeof editingItem.stock === 'number' ? editingItem.stock : 1),
        school: editingItem.school || user?.school || '',
        location: editingItem.location || 'Cổng trường / KTX',
        condition: editingItem.condition || 'Mới 95%',
        description: editingItem.description || '',
        imageFile: null,
        usageDuration: d.usageDuration || 'Đã dùng 1 học kỳ',
        warrantyNote: d.warrantyNote || 'Kiểm tra trực tiếp khi giao nhận',
        turnaround: d.turnaround || '12 - 24 giờ',
        revisions: d.revisions || 'Miễn phí 2 vòng chỉnh sửa',
        deliveryFormat: d.deliveryFormat || 'File online / Gặp trực tiếp tại trường',
        leadTime: d.leadTime || '1 - 2 ngày hoàn thiện',
        customizable: d.customizable || 'Có nhận làm theo mẫu',
        material: d.material || 'Nguyên liệu thủ công HSSV'
      });
    } else {
      setForm({
        ...EMPTY_LISTING_FORM,
        school: user?.school || ''
      });
    }
  }, [open, editingItem, user]);

  useEffect(() => {
    if (!form.imageFile) {
      setImagePreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(form.imageFile);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.imageFile]);

  if (!open) return null;

  function handleTypeChange(nextType) {
    const defaultCategory =
      nextType === 'service' ? 'Thiết Kế Slide' : nextType === 'diy' ? 'Hoa Len & DIY' : 'Sách & Đề Cương';
    const defaultCondition =
      nextType === 'service' ? 'Bàn giao trong 24h' : nextType === 'diy' ? 'Làm thủ công mới 100%' : 'Mới 95%';
    setForm((prev) => ({ ...prev, type: nextType, category: defaultCategory, condition: defaultCondition }));
  }

  function buildDetailsByType() {
    if (form.type === 'service') {
      return {
        turnaround: form.turnaround,
        revisions: form.revisions,
        deliveryFormat: form.deliveryFormat
      };
    }
    if (form.type === 'diy') {
      return {
        leadTime: form.leadTime,
        customizable: form.customizable,
        material: form.material
      };
    }
    return {
      usageDuration: form.usageDuration,
      warrantyNote: form.warrantyNote
    };
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!isEditing && !user?.verified) {
      onNotify('Tài khoản chưa xác thực HSSV không thể đăng bán. Hãy xác thực HSSV trước');
      return;
    }
    setSubmitting(true);
    try {
      const details = buildDetailsByType();
      const parsedStock =
        form.type === '2hand'
          ? Math.max(isEditing ? 0 : 1, Math.floor(Number(form.stock) || 0))
          : undefined;
      if (isEditing) {
        await handleUpdateListing(editingItem.id, {
          title: form.title,
          category: form.category,
          type: form.type,
          price: Number(form.price),
          ...(form.type === '2hand' ? { stock: parsedStock } : {}),
          school: form.school,
          location: form.location,
          condition: form.condition,
          description: form.description,
          imageFile: form.imageFile,
          details
        });
        onClose();
        onNotify('Đã cập nhật tin đăng');
      } else {
        await handleCreateListing({
          title: form.title,
          category: form.category,
          type: form.type,
          price: Number(form.price),
          ...(form.type === '2hand' ? { stock: parsedStock } : {}),
          school: form.school,
          location: form.location,
          condition: form.condition,
          description: form.description,
          imageFile: form.imageFile,
          sellerName: user?.name || user?.school || 'Thành viên UniCo',
          details
        });
        onClose();
        onNotify('Đã đăng tin mới');
      }
    } catch (err) {
      onNotify(err.message || 'Lỗi lưu tin đăng');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-center bg-black/55 ${
        isMobile ? 'items-end p-0' : 'items-center p-4'
      }`}
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        className={`w-full overflow-y-auto border border-borderSubtle bg-surface space-y-4 text-xs shadow-[var(--shadow-float)] ${
          isMobile
            ? 'animate-sheet-up max-h-[92dvh] rounded-t-2xl border-b-0 px-4 pt-2 pb-safe'
            : 'max-h-[90vh] max-w-lg rounded-2xl p-6'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {isMobile && (
          <div className="mx-auto h-1 w-10 rounded-full bg-borderStrong" aria-hidden="true" />
        )}
        <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
          <h2 className="text-base font-medium text-ink">
            {isEditing ? 'Chỉnh sửa tin đăng HSSV' : 'Đăng tin mới (2hand / Dịch vụ / DIY)'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surfaceAlt hover:text-ink transition-colors duration-150 ease-unslop"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {!isEditing && !user?.verified && (
          <div className="rounded-xl border border-danger/30 bg-dangerSoft p-3.5 space-y-2">
            <div className="font-medium text-danger">
              Tài khoản hiện tại chưa xác thực HSSV — chức năng Đăng bán đang bị khóa
            </div>
            <p className="text-secondary">Vui lòng xác thực email .edu/.edu.vn hoặc thẻ HSSV để đăng bán sản phẩm, dịch vụ.</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="h-8 rounded-lg bg-accent px-3 font-medium text-white dark:bg-ink dark:text-canvas"
            >
              Mở khung xác thực HSSV
            </button>
          </div>
        )}

        <div>
          <label className="block font-medium text-secondary mb-1">Tên sản phẩm hoặc dịch vụ *</label>
          <input
            required
            placeholder="VD: Giáo trình Giải tích 1 / Làm slide thuyết trình / Hoa len"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block font-medium text-secondary mb-1">Mảng giao dịch</label>
            <select
              value={form.type}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink"
            >
              <option value="2hand">Đồ 2hand</option>
              <option value="service">Dịch vụ HSSV</option>
              <option value="diy">Góc DIY</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-secondary mb-1">Danh mục</label>
            <input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink"
            />
          </div>
          <div>
            <label className="block font-medium text-secondary mb-1">Giá bán (VNĐ) *</label>
            <input
              required
              type="number"
              min="1000"
              step="1000"
              placeholder="50000"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 font-mono tabular-nums text-ink placeholder:text-muted"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-secondary mb-1">Trường HSSV *</label>
            <input
              required
              placeholder="VD: THPT Tùng Thiện / ĐH Bách Khoa"
              value={form.school}
              onChange={(e) => setForm({ ...form, school: e.target.value })}
              className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
            />
          </div>
          <div>
            <label className="block font-medium text-secondary mb-1">Điểm hẹn / cách bàn giao</label>
            <input
              placeholder="VD: Cổng trường / KTX / Giao file online"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="h-9 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
            />
          </div>
        </div>

        {form.type === 'service' && (
          <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3.5 space-y-2.5">
            <div className="font-medium text-ink">Trường riêng · Dịch vụ HSSV</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">Thời gian bàn giao / nhận lịch</label>
                <input
                  value={form.turnaround}
                  onChange={(e) => setForm({ ...form, turnaround: e.target.value, condition: e.target.value })}
                  className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">Chính sách chỉnh sửa</label>
                <input
                  value={form.revisions}
                  onChange={(e) => setForm({ ...form, revisions: e.target.value })}
                  className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-secondary mb-1">Định dạng / cách bàn giao sản phẩm</label>
              <input
                value={form.deliveryFormat}
                onChange={(e) => setForm({ ...form, deliveryFormat: e.target.value })}
                className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
              />
            </div>
          </div>
        )}

        {form.type === 'diy' && (
          <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3.5 space-y-2.5">
            <div className="font-medium text-ink">Trường riêng · Góc DIY thủ công</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">Thời gian làm thủ công</label>
                <input
                  value={form.leadTime}
                  onChange={(e) => setForm({ ...form, leadTime: e.target.value, condition: e.target.value })}
                  className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">Tùy chỉnh theo yêu cầu</label>
                <input
                  value={form.customizable}
                  onChange={(e) => setForm({ ...form, customizable: e.target.value })}
                  className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-secondary mb-1">Chất liệu / nguyên liệu</label>
              <input
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
                className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
              />
            </div>
          </div>
        )}

        {form.type === '2hand' && (
          <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3.5 space-y-2.5">
            <div className="font-medium text-ink">Trường riêng · Đồ 2hand HSSV</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">Tình trạng tổng quan</label>
                <input
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">Thời gian đã sử dụng</label>
                <input
                  value={form.usageDuration}
                  onChange={(e) => setForm({ ...form, usageDuration: e.target.value })}
                  className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">Số lượng tồn kho</label>
                <input
                  type="number"
                  min={isEditing ? 0 : 1}
                  step="1"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 font-mono tabular-nums text-ink"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-secondary mb-1">Cam kết kiểm tra / bảo hành ngắn hạn</label>
              <input
                value={form.warrantyNote}
                onChange={(e) => setForm({ ...form, warrantyNote: e.target.value })}
                className="h-8 w-full rounded-lg border border-borderSubtle bg-surface px-2.5 text-ink"
              />
            </div>
          </div>
        )}

        <div className="space-y-2">
          <label className="block font-medium text-secondary">
            {isEditing ? 'Đổi ảnh minh họa mới (JPG, PNG, WEBP, GIF, tối đa 5MB)' : 'Ảnh minh họa (JPG, PNG, WEBP, GIF, tối đa 5MB)'}
          </label>
          {imagePreviewUrl ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-2">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={imagePreviewUrl}
                  alt="Xem trước ảnh tin đăng"
                  className="h-12 w-16 shrink-0 rounded-lg object-cover border border-borderSubtle"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-ink">{form.imageFile?.name}</div>
                  <div className="font-mono text-[11px] tabular-nums text-muted">
                    {((form.imageFile?.size || 0) / 1024).toFixed(0)} KB · Sẵn sàng tải lên
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, imageFile: null }))}
                className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-muted hover:text-danger"
              >
                Bỏ ảnh
              </button>
            </div>
          ) : (
            isEditing && editingItem?.image && (
              <div className="flex items-center gap-2 rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-2">
                <img
                  src={editingItem.image}
                  alt={editingItem.title}
                  className="h-12 w-16 rounded-lg object-cover border border-borderSubtle"
                />
                <span className="text-xs text-muted">Đang dùng ảnh hiện tại — chọn tệp bên dưới nếu muốn thay đổi</span>
              </div>
            )
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              const check = validateImageFile(file);
              if (!check.ok) {
                setImageFileError(check.error);
                setForm((prev) => ({ ...prev, imageFile: null }));
                e.target.value = '';
                onNotify(check.error);
                return;
              }
              setImageFileError('');
              setForm((prev) => ({ ...prev, imageFile: file }));
            }}
            className="w-full text-xs text-muted"
          />
          {imageFileError && (
            <p className="text-xs font-medium text-danger">{imageFileError}</p>
          )}
        </div>

        <div>
          <label className="block font-medium text-secondary mb-1">Mô tả chi tiết</label>
          <textarea
            rows={2}
            placeholder="Mô tả rõ tình trạng, quy trình làm việc hoặc điểm hẹn tại trường"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 py-2 text-ink placeholder:text-muted"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || (!isEditing && !user?.verified)}
          className="h-10 w-full rounded-lg bg-accent font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
        >
          {submitting ? 'Đang lưu' : isEditing ? 'Lưu chỉnh sửa' : 'Đăng tin lên chợ UniCo'}
        </button>
      </form>
    </div>
  );
}
