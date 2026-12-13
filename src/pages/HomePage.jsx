import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  SlidersHorizontal,
  RotateCcw,
  ArrowUpRight,
  Search,
  LayoutGrid,
  Rows3,
  X
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

const TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: '2hand', label: 'Đồ 2hand' },
  { id: 'service', label: 'Dịch vụ HSSV' },
  { id: 'diy', label: 'Góc DIY' }
];

export default function HomePage({ onSelectListing, onOpenSell, onNotify }) {
  const { isMobile, listings, allListings, loading, filters, setFilters, addToCart, user } = useStore();
  const [selectedSchool, setSelectedSchool] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [mobileGridCols, setMobileGridCols] = useState('2');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const baseListings = allListings.length ? allListings : listings;

  const schoolOptions = useMemo(() => {
    const set = new Set(baseListings.map((i) => i.school).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [baseListings]);

  const categoryCounts = useMemo(() => {
    let service = 0;
    let diy = 0;
    for (const item of baseListings) {
      if (item.type === 'service') service += 1;
      else if (item.type === 'diy') diy += 1;
    }
    return { service, diy };
  }, [baseListings]);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      const matchSchool = selectedSchool === 'all' || item.school === selectedSchool;
      const numericMax = Number(maxPrice);
      const matchPrice = !numericMax || numericMax <= 0 || Number(item.price) <= numericMax;
      return matchSchool && matchPrice;
    });
  }, [listings, selectedSchool, maxPrice]);

  const hasActiveFilter =
    filters.type !== 'all' || Boolean(filters.q) || selectedSchool !== 'all' || Boolean(maxPrice);
  const hasSecondaryFilter = selectedSchool !== 'all' || Boolean(maxPrice);

  function handleResetFilters() {
    setFilters({ type: 'all', category: 'all', q: '', sort: 'newest' });
    setSelectedSchool('all');
    setMaxPrice('');
  }

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-8">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-end pb-5 sm:pb-8 border-b border-borderSubtle"
      >
        <div className="lg:col-span-7 space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-[11px] sm:text-xs text-muted">
            <span>Chợ học sinh THPT và sinh viên</span>
            {user && (
              <span className="inline-flex items-center gap-1.5 text-secondary">
                <span className={`h-1.5 w-1.5 rounded-full ${user.verified ? 'bg-positive' : 'bg-warning'}`} />
                {user.school} · {user.verified ? 'Đã xác thực' : 'Chưa xác thực'}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.16] text-ink">
            Trao đổi đồ 2hand, đặt dịch vụ HSSV và quà DIY ngay tại trường
          </h1>

          {!isMobile && (
            <p className="text-sm text-secondary max-w-xl leading-relaxed">
              Kết nối mua bán giáo trình, đồ dùng học tập, sản phẩm thủ công và dịch vụ thiết kế slide, chụp ảnh, quay video giữa học sinh THPT và sinh viên.
            </p>
          )}

          <div className="pt-1 sm:pt-2 flex flex-wrap gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, type: 'all' }))}
              className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas dark:hover:bg-ink/90 transition-colors duration-150 ease-unslop active:scale-[0.98]"
            >
              Xem tất cả tin đăng
            </button>
            <button
              type="button"
              onClick={onOpenSell}
              className="inline-flex h-10 items-center rounded-lg border border-borderSubtle bg-surface px-4 text-xs font-medium text-ink hover:border-borderStrong transition-colors duration-150 ease-unslop active:scale-[0.98]"
            >
              Đăng bán nhanh
            </button>
          </div>
        </div>

        <div
          className={`lg:col-span-5 rounded-xl border border-borderSubtle bg-surface ${
            isMobile
              ? 'grid grid-cols-2 divide-x divide-borderSubtle'
              : 'divide-y divide-borderSubtle'
          }`}
        >
          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, type: 'service' }))}
            className={`group w-full text-left flex items-start justify-between gap-2 sm:gap-4 hover:bg-surfaceAlt/60 transition-colors duration-150 ease-unslop ${
              isMobile ? 'p-3 rounded-l-xl' : 'p-4 rounded-t-xl'
            }`}
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs sm:text-sm font-medium text-ink">Dịch vụ HSSV</span>
                <span className="font-mono text-[11px] sm:text-xs tabular-nums text-muted">
                  {categoryCounts.service} tin
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-secondary line-clamp-2">
                {isMobile
                  ? 'Slide, kỷ yếu, video đặt lịch cùng bạn học'
                  : 'Slide, kỷ yếu và video — đặt lịch linh hoạt cùng bạn học sinh, sinh viên'}
              </p>
            </div>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-muted group-hover:text-ink transition-colors duration-150 ease-unslop mt-0.5"
              strokeWidth={1.5}
            />
          </button>

          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, type: 'diy' }))}
            className={`group w-full text-left flex items-start justify-between gap-2 sm:gap-4 hover:bg-surfaceAlt/60 transition-colors duration-150 ease-unslop ${
              isMobile ? 'p-3 rounded-r-xl' : 'p-4 rounded-b-xl'
            }`}
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs sm:text-sm font-medium text-ink">Góc DIY</span>
                <span className="font-mono text-[11px] sm:text-xs tabular-nums text-muted">
                  {categoryCounts.diy} tin
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-secondary line-clamp-2">
                {isMobile
                  ? 'Hoa len, quà thủ công giao tại trường & KTX'
                  : 'Hoa len và quà thủ công — làm theo yêu cầu, hẹn giao tại trường và KTX'}
              </p>
            </div>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-muted group-hover:text-ink transition-colors duration-150 ease-unslop mt-0.5"
              strokeWidth={1.5}
            />
          </button>
        </div>
      </motion.section>

      <section className="space-y-3 sm:space-y-4">
        <div className="rounded-xl border border-borderSubtle bg-surface p-2.5 sm:p-3 space-y-2.5 sm:space-y-3">
          {isMobile && (
            <div className="flex items-center gap-2">
              <div className="flex h-10 flex-1 items-center gap-2 rounded-lg border border-borderSubtle bg-surfaceAlt px-3">
                <Search className="h-4 w-4 text-muted shrink-0" strokeWidth={1.5} />
                <input
                  type="text"
                  value={filters.q}
                  onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
                  placeholder="Tìm sách, slide, DIY, trường..."
                  aria-label="Tìm kiếm tin đăng"
                  className="w-full bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
                />
                {filters.q && (
                  <button
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, q: '' }))}
                    aria-label="Xóa từ khóa"
                    className="text-muted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                aria-label="Mở bộ lọc nhanh"
                className={`relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
                  mobileFiltersOpen || hasSecondaryFilter
                    ? 'border-accent bg-accentSoft text-accent'
                    : 'border-borderSubtle bg-surfaceAlt text-ink'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
                <span>Lọc</span>
                {hasSecondaryFilter && (
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                )}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 sm:pb-0 no-scrollbar">
              {TABS.map((t) => {
                const active = filters.type === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, type: t.id }))}
                    className={`inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
                      active
                        ? 'bg-ink text-canvas'
                        : 'bg-surfaceAlt text-secondary hover:text-ink'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 ml-auto sm:ml-0">
              {isMobile && (
                <div
                  className="inline-flex h-8 items-center rounded-lg border border-borderSubtle bg-surfaceAlt p-0.5"
                  role="group"
                  aria-label="Chế độ hiển thị lưới"
                >
                  <button
                    type="button"
                    onClick={() => setMobileGridCols('2')}
                    aria-label="Hiển thị 2 cột"
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                      mobileGridCols === '2'
                        ? 'bg-surface text-ink shadow-[var(--shadow-sm)]'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileGridCols('1')}
                    aria-label="Hiển thị 1 cột"
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                      mobileGridCols === '1'
                        ? 'bg-surface text-ink shadow-[var(--shadow-sm)]'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Rows3 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                </div>
              )}

              <select
                value={filters.sort}
                onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}
                aria-label="Sắp xếp tin đăng"
                className="h-8 rounded-lg border border-borderSubtle bg-surfaceAlt px-2.5 sm:px-3 text-xs font-medium text-ink focus:outline-none"
              >
                <option value="newest">Mới nhất</option>
                <option value="popular">Bán chạy nhất</option>
                <option value="price-asc">Giá thấp đến cao</option>
                <option value="price-desc">Giá cao đến thấp</option>
              </select>
            </div>
          </div>

          {(!isMobile || mobileFiltersOpen) && (
            <div className="flex flex-wrap items-center gap-2 pt-2.5 sm:pt-3 border-t border-borderSubtle text-xs">
              {!isMobile && (
                <span className="inline-flex items-center gap-1.5 text-muted font-medium mr-1">
                  <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
                  Lọc nhanh
                </span>
              )}

              <select
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                aria-label="Lọc theo trường học"
                className="h-9 sm:h-8 w-full sm:w-auto rounded-lg border border-borderSubtle bg-surfaceAlt px-3 text-xs text-ink focus:outline-none"
              >
                <option value="all">Tất cả trường HSSV</option>
                {schoolOptions.filter((s) => s !== 'all').map((school) => (
                  <option key={school} value={school}>
                    {school}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min="0"
                step="10000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Ngân sách tối đa (₫)"
                aria-label="Ngân sách tối đa"
                className="h-9 sm:h-8 flex-1 sm:flex-none sm:w-44 rounded-lg border border-borderSubtle bg-surfaceAlt px-3 font-mono text-xs tabular-nums text-ink placeholder:font-sans placeholder:text-muted focus:outline-none"
              />

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-accent hover:bg-accentSoft transition-colors duration-150 ease-unslop"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Đặt lại
                </button>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div
            className={`grid ${
              isMobile
                ? mobileGridCols === '2'
                  ? 'grid-cols-2 gap-2.5'
                  : 'grid-cols-1 gap-3.5'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
            }`}
          >
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={`${isMobile && mobileGridCols === '2' ? 'h-60' : 'h-80'} rounded-xl border border-borderSubtle bg-surfaceAlt/70`}
              />
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="rounded-xl border border-borderSubtle bg-surface p-8 sm:p-12 text-center space-y-3">
            <p className="text-sm font-medium text-ink">Chưa có tin đăng phù hợp bộ lọc hiện tại</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors duration-150 ease-unslop"
            >
              Xem tất cả tin đăng
            </button>
          </div>
        ) : (
          <div
            className={`grid ${
              isMobile
                ? mobileGridCols === '2'
                  ? 'grid-cols-2 gap-2.5'
                  : 'grid-cols-1 gap-3.5'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
            }`}
          >
            {filteredListings.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                compact={isMobile && mobileGridCols === '2'}
                onSelect={onSelectListing}
                onAddToCart={(prod, qty) => {
                  const res = addToCart(prod, qty);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
