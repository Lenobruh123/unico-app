import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, ImagePlus, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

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
  oldPrice: '',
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

export default function SellFormPage({ onNotify }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    allListings,
    listings,
    loading,
    setWorkspaceMode,
    handleCreateListing,
    handleUpdateListing
  } = useStore();

  const isEditing = Boolean(id);
  const pool = allListings.length ? allListings : listings;
  const editingItem = useMemo(
    () => (isEditing ? pool.find((item) => item.id === id) || null : null),
    [isEditing, pool, id]
  );

  const [form, setForm] = useState(EMPTY_LISTING_FORM);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [imageFileError, setImageFileError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user?.verified) {
      if (onNotify) {
        onNotify(
          'Tài khoản chưa xác thực HSSV chỉ được xem và mua đơn tối đa 200.000₫. Vui lòng xác thực để đăng bán.'
        );
      }
      const target = isEditing ? `/sell/edit/${id}` : '/sell/new';
      navigate(`/profile?section=verify&redirect=${encodeURIComponent(target)}`, { replace: true });
    }
  }, [user?.verified, isEditing, id, navigate, onNotify]);

  useEffect(() => {
    setImageFileError('');
    if (isEditing && editingItem) {
      const d = editingItem.details || {};
      setForm({
        title: editingItem.title || '',
        category: editingItem.category || 'Đồ 2hand',
        type: editingItem.type || '2hand',
        price: String(editingItem.price || ''),
        oldPrice: editingItem.oldPrice ? String(editingItem.oldPrice) : '',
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
    } else if (!isEditing) {
      setForm({
        ...EMPTY_LISTING_FORM,
        school: user?.school || ''
      });
    }
  }, [isEditing, editingItem, user?.school]);

  useEffect(() => {
    if (!form.imageFile) {
      setImagePreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(form.imageFile);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.imageFile]);

  function handleTypeChange(nextType) {
    const defaultCategory =
      nextType === 'service'
        ? 'Thiết Kế Slide'
        : nextType === 'diy'
          ? 'Hoa Len & DIY'
          : 'Sách & Đề Cương';
    const defaultCondition =
      nextType === 'service'
        ? 'Bàn giao trong 24h'
        : nextType === 'diy'
          ? 'Làm thủ công mới 100%'
          : 'Mới 95%';
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: defaultCategory,
      condition: defaultCondition
    }));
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

  const previewItem = useMemo(() => {
    const parsedPrice = Number(form.price) || 0;
    const parsedOldPrice = Number(form.oldPrice) || 0;
    const parsedStock =
      form.type === '2hand' ? Math.max(0, Math.floor(Number(form.stock) || 1)) : null;

    return {
      id: editingItem?.id || 'preview-draft',
      title: form.title.trim() || 'Tên sản phẩm / dịch vụ của bạn sẽ hiển thị ở đây',
      category: form.category.trim() || 'Danh mục',
      type: form.type,
      price: parsedPrice > 0 ? parsedPrice : 50000,
      oldPrice: parsedOldPrice > parsedPrice ? parsedOldPrice : undefined,
      school: form.school.trim() || user?.school || 'Tên trường THPT / Đại học',
      location: form.location.trim() || 'Cổng trường / KTX',
      condition: form.condition.trim() || 'Mới 95%',
      sellerName: user?.name || 'Thành viên UniCo',
      sellerId: user?.id || 'u-local',
      verifiedSeller: Boolean(user?.verified),
      avgRating: editingItem?.avgRating || 5.0,
      stock: parsedStock,
      image: imagePreviewUrl || editingItem?.image || './products/prod-01.jpg',
      details: buildDetailsByType()
    };
  }, [form, imagePreviewUrl, editingItem, user]);

  async function onSubmit(e) {
    e.preventDefault();
    if (!user?.verified) {
      if (onNotify) onNotify('Vui lòng xác thực HSSV trước khi đăng bán.');
      navigate('/profile?section=verify');
      return;
    }
    setSubmitting(true);
    try {
      const details = buildDetailsByType();
      const parsedStock =
        form.type === '2hand'
          ? Math.max(isEditing ? 0 : 1, Math.floor(Number(form.stock) || 0))
          : undefined;
      const payload = {
        title: form.title,
        category: form.category,
        type: form.type,
        price: Number(form.price),
        ...(Number(form.oldPrice) > Number(form.price) ? { oldPrice: Number(form.oldPrice) } : {}),
        ...(form.type === '2hand' ? { stock: parsedStock } : {}),
        school: form.school,
        location: form.location,
        condition: form.condition,
        description: form.description,
        imageFile: form.imageFile,
        details
      };

      if (isEditing && editingItem) {
        await handleUpdateListing(editingItem.id, payload);
        if (onNotify) onNotify('Đã cập nhật tin đăng thành công');
        setWorkspaceMode('seller');
        navigate('/seller-center');
      } else {
        const created = await handleCreateListing({
          ...payload,
          sellerName: user?.name || user?.school || 'Thành viên UniCo'
        });
        if (onNotify) onNotify('Đã đăng tin mới lên chợ UniCo');
        if (created?.id) {
          navigate(`/listing/${created.id}`);
        } else {
          setWorkspaceMode('seller');
          navigate('/seller-center');
        }
      }
    } catch (err) {
      if (onNotify) onNotify(err.message || 'Lỗi lưu tin đăng');
    } finally {
      setSubmitting(false);
    }
  }

  if (!user?.verified) return null;

  if (isEditing && !loading && !editingItem) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-3">
        <h1 className="text-lg font-medium text-ink">Không tìm thấy tin đăng cần chỉnh sửa</h1>
        <p className="text-xs text-secondary">
          Tin đăng có thể đã bị xóa hoặc đường dẫn không hợp lệ.
        </p>
        <Link
          to="/seller-center"
          onClick={() => setWorkspaceMode('seller')}
          className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-medium text-white"
        >
          Quay về Kênh người bán
        </Link>
      </div>
    );
  }

  if (isEditing && editingItem && editingItem.sellerId !== user.id) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-3">
        <h1 className="text-lg font-medium text-ink">Bạn không có quyền chỉnh sửa tin đăng này</h1>
        <p className="text-xs text-secondary">
          Chỉ tài khoản người bán đã tạo tin mới có thể cập nhật nội dung.
        </p>
        <Link
          to={`/listing/${editingItem.id}`}
          className="inline-flex h-9 items-center rounded-lg border border-borderSubtle bg-surface px-4 text-xs font-medium text-ink"
        >
          Xem trang chi tiết tin
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setWorkspaceMode('seller');
              navigate('/seller-center');
            }}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-borderSubtle bg-surface px-2.5 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Kênh người bán</span>
          </button>
          <div>
            <h1 className="text-base sm:text-xl font-medium text-ink">
              {isEditing ? 'Chỉnh sửa tin đăng HSSV' : 'Đăng tin mới trên UniCo'}
            </h1>
            <p className="text-xs text-muted">
              Người bán:{' '}
              <span className="font-medium text-ink">
                {user.name} · {user.school}
              </span>
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-positive/30 bg-positiveSoft px-3 py-1 text-xs font-medium text-positive">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>HSSV đã xác thực</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={onSubmit}
          className="lg:col-span-7 xl:col-span-8 rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 space-y-4 text-xs shadow-[var(--shadow-sm)]"
        >
          <div>
            <label className="block font-medium text-secondary mb-1">
              Tên sản phẩm hoặc dịch vụ *
            </label>
            <input
              required
              placeholder="VD: Giáo trình Giải tích 1 / Làm slide thuyết trình / Hoa len"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-10 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-secondary mb-1">Mảng giao dịch</label>
              <select
                value={form.type}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="h-10 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink"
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
                className="h-10 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink"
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
                className="h-10 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 font-mono tabular-nums text-ink placeholder:text-muted"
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
                className="h-10 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>
            <div>
              <label className="block font-medium text-secondary mb-1">Điểm hẹn / cách bàn giao</label>
              <input
                placeholder="VD: Cổng trường / KTX / Giao file online"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="h-10 w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-ink placeholder:text-muted"
              />
            </div>
          </div>

          {form.type === 'service' && (
            <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 space-y-3">
              <div className="font-medium text-ink">Thông số riêng · Dịch vụ HSSV</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-secondary mb-1">
                    Thời gian bàn giao / nhận lịch
                  </label>
                  <input
                    value={form.turnaround}
                    onChange={(e) =>
                      setForm({ ...form, turnaround: e.target.value, condition: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-secondary mb-1">
                    Chính sách chỉnh sửa
                  </label>
                  <input
                    value={form.revisions}
                    onChange={(e) => setForm({ ...form, revisions: e.target.value })}
                    className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">
                  Định dạng / cách bàn giao sản phẩm
                </label>
                <input
                  value={form.deliveryFormat}
                  onChange={(e) => setForm({ ...form, deliveryFormat: e.target.value })}
                  className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                />
              </div>
            </div>
          )}

          {form.type === 'diy' && (
            <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 space-y-3">
              <div className="font-medium text-ink">Thông số riêng · Góc DIY thủ công</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-secondary mb-1">
                    Thời gian làm thủ công
                  </label>
                  <input
                    value={form.leadTime}
                    onChange={(e) =>
                      setForm({ ...form, leadTime: e.target.value, condition: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-secondary mb-1">
                    Tùy chỉnh theo yêu cầu
                  </label>
                  <input
                    value={form.customizable}
                    onChange={(e) => setForm({ ...form, customizable: e.target.value })}
                    className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">
                  Chất liệu / nguyên liệu
                </label>
                <input
                  value={form.material}
                  onChange={(e) => setForm({ ...form, material: e.target.value })}
                  className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                />
              </div>
            </div>
          )}

          {form.type === '2hand' && (
            <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-4 space-y-3">
              <div className="font-medium text-ink">Thông số riêng · Đồ 2hand HSSV</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-secondary mb-1">
                    Tình trạng tổng quan
                  </label>
                  <input
                    value={form.condition}
                    onChange={(e) => setForm({ ...form, condition: e.target.value })}
                    className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-secondary mb-1">
                    Thời gian đã sử dụng
                  </label>
                  <input
                    value={form.usageDuration}
                    onChange={(e) => setForm({ ...form, usageDuration: e.target.value })}
                    className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-secondary mb-1">
                    Số lượng tồn kho
                  </label>
                  <input
                    type="number"
                    min={isEditing ? 0 : 1}
                    step="1"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 font-mono tabular-nums text-ink"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-secondary mb-1">
                  Cam kết kiểm tra / bảo hành ngắn hạn
                </label>
                <input
                  value={form.warrantyNote}
                  onChange={(e) => setForm({ ...form, warrantyNote: e.target.value })}
                  className="h-9 w-full rounded-lg border border-borderSubtle bg-surface px-3 text-ink"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="block font-medium text-secondary">
              {isEditing
                ? 'Đổi ảnh minh họa mới (JPG, PNG, WEBP, GIF, tối đa 5MB)'
                : 'Ảnh minh họa (JPG, PNG, WEBP, GIF, tối đa 5MB)'}
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-borderStrong bg-surfaceAlt px-3.5 text-xs font-medium text-ink hover:bg-surface transition-colors">
                <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{form.imageFile ? 'Chọn ảnh khác' : 'Tải ảnh sản phẩm'}</span>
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
                      if (onNotify) onNotify(check.error);
                      return;
                    }
                    setImageFileError('');
                    setForm((prev) => ({ ...prev, imageFile: file }));
                  }}
                  className="hidden"
                />
              </label>
              {form.imageFile && (
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="truncate max-w-[200px] text-ink font-medium">
                    {form.imageFile.name}
                  </span>
                  <span className="font-mono tabular-nums">
                    ({((form.imageFile.size || 0) / 1024).toFixed(0)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, imageFile: null }))}
                    className="text-danger hover:underline"
                  >
                    Bỏ ảnh
                  </button>
                </div>
              )}
            </div>
            {imageFileError && <p className="text-xs font-medium text-danger">{imageFileError}</p>}
          </div>

          <div>
            <label className="block font-medium text-secondary mb-1">Mô tả chi tiết</label>
            <textarea
              rows={4}
              placeholder="Mô tả rõ tình trạng thực tế, quy trình làm việc, mẫu tùy chọn hoặc điểm hẹn nhận tại trường..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-borderSubtle bg-surfaceAlt px-3 py-2.5 text-ink placeholder:text-muted"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-borderSubtle">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="h-10 rounded-lg border border-borderSubtle bg-surface px-4 font-medium text-secondary hover:text-ink"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-lg bg-accent px-6 font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas disabled:opacity-50"
            >
              {submitting
                ? 'Đang lưu...'
                : isEditing
                  ? 'Lưu thay đổi tin đăng'
                  : 'Đăng tin lên chợ UniCo'}
            </button>
          </div>
        </form>

        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 space-y-3">
          <div className="rounded-2xl border border-borderSubtle bg-surface p-4 space-y-3 shadow-[var(--shadow-sm)]">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                <Eye className="h-4 w-4 text-accent" strokeWidth={1.6} />
                <span>Xem trước thẻ sản phẩm (Live)</span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-accentSoft px-2 py-0.5 text-[10px] font-medium text-accent">
                <Sparkles className="h-3 w-3" strokeWidth={1.7} />
                Thời gian thực
              </span>
            </div>

            <div className="pointer-events-none select-none">
              <ProductCard item={previewItem} onSelect={() => {}} isLiked={false} />
            </div>

            <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 p-3 text-[11px] text-secondary space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-ink">
                <ImagePlus className="h-3.5 w-3.5 text-muted" strokeWidth={1.6} />
                <span>Mẹo giúp tin bán nhanh hơn</span>
              </div>
              <p>
                Ghi rõ tình trạng thật, điểm hẹn 0đ ship (cổng trường/KTX) và ảnh chụp rõ sáng. Tin có giá trên{' '}
                <span className="font-mono tabular-nums font-medium text-ink">200.000₫</span> sẽ tự động hiển thị huy hiệu bảo vệ KnosPay Escrow.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
