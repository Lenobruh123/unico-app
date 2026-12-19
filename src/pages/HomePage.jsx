import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  SlidersHorizontal,
  RotateCcw,
  Search,
  LayoutGrid,
  Rows3,
  Heart,
  School,
  ArrowUpDown
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import {
  CraftCheckbox,
  DissolveInput,
  EASE_CRAFT,
  MorphDropdown,
  NumberPopIn,
  OrganicSkeletonCard
} from '../components/MotionPrimitives';

const TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: '2hand', label: 'Đồ 2hand' },
  { id: 'service', label: 'Dịch vụ HSSV' },
  { id: 'diy', label: 'Góc DIY' },
  { id: 'favorites', label: 'Đã tim' }
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'popular', label: 'Bán chạy nhất' },
  { value: 'price-asc', label: 'Giá thấp đến cao' },
  { value: 'price-desc', label: 'Giá cao đến thấp' }
];

const PAGE_LOAD_SHUFFLE_SEED = Math.floor(Math.random() * 2147483647) || 1337;
const BATCH_SIZE = 24;
const MAX_INFINITE_ITEMS = 480;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed(items, seed, avoidFirstId = null) {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirstId && arr.length > 1 && arr[0]?.id === avoidFirstId) {
    const swapIdx = 1 + Math.floor(rand() * (arr.length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

export default function HomePage({ onSelectListing, onOpenChat, onNotify }) {
  const {
    viewport,
    isMobile,
    isAuthenticated,
    listings,
    allListings,
    loading,
    filters,
    setFilters,
    favoritesCount,
    isFavorite,
    toggleFavorite
  } = useStore();

  const visibleTabs = useMemo(
    () => (isAuthenticated ? TABS : TABS.filter((t) => t.id !== 'favorites')),
    [isAuthenticated]
  );
  const [selectedSchool, setSelectedSchool] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyKnosPay, setOnlyKnosPay] = useState(false);
  const [mobileGridCols, setMobileGridCols] = useState('2');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [hasExplicitSort, setHasExplicitSort] = useState(false);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const loadMoreRef = useRef(null);

  const baseListings = allListings.length ? allListings : listings;

  const schoolOptions = useMemo(() => {
    const set = new Set(baseListings.map((i) => i.school).filter(Boolean));
    return [
      { value: 'all', label: 'Tất cả trường HSSV' },
      ...Array.from(set).map((school) => ({ value: school, label: school }))
    ];
  }, [baseListings]);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      const matchFavorite = filters.type !== 'favorites' || isFavorite(item.id);
      const matchSchool = selectedSchool === 'all' || item.school === selectedSchool;
      const numericMax = Number(maxPrice);
      const matchPrice = !numericMax || numericMax <= 0 || Number(item.price) <= numericMax;
      const remainingStock = typeof item.stock === 'number' ? item.stock : 1;
      const matchStock = !onlyInStock || remainingStock > 0;
      const matchKnosPay = !onlyKnosPay || Number(item.price) > 200000;
      return matchFavorite && matchSchool && matchPrice && matchStock && matchKnosPay;
    });
  }, [listings, filters.type, isFavorite, selectedSchool, maxPrice, onlyInStock, onlyKnosPay]);

  const hasActiveFilter =
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    Boolean(filters.q) ||
    selectedSchool !== 'all' ||
    Boolean(maxPrice) ||
    onlyInStock ||
    onlyKnosPay;
  const hasSecondaryFilter =
    selectedSchool !== 'all' || Boolean(maxPrice) || onlyInStock || onlyKnosPay;

  const useRandomOrder = !hasExplicitSort && filters.sort === 'newest';

  const orderedListings = useMemo(() => {
    if (!useRandomOrder || filteredListings.length <= 1) return filteredListings;
    return shuffleWithSeed(filteredListings, PAGE_LOAD_SHUFFLE_SEED);
  }, [filteredListings, useRandomOrder]);

  const canInfiniteLoop =
    useRandomOrder &&
    filters.type !== 'favorites' &&
    filters.category === 'all' &&
    !String(filters.q || '').trim() &&
    !hasSecondaryFilter &&
    orderedListings.length > 0;

  const maxTargetCount = canInfiniteLoop ? MAX_INFINITE_ITEMS : orderedListings.length;
  const canLoadMore = visibleCount < maxTargetCount;

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [
    filters.type,
    filters.category,
    filters.q,
    filters.sort,
    hasExplicitSort,
    selectedSchool,
    maxPrice,
    onlyInStock,
    onlyKnosPay
  ]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !canLoadMore || loading) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(maxTargetCount, prev + BATCH_SIZE));
        }
      },
      { rootMargin: '420px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [canLoadMore, loading, maxTargetCount]);

  const displayedEntries = useMemo(() => {
    const target = Math.min(visibleCount, maxTargetCount);
    if (target <= 0 || orderedListings.length === 0) return [];
    if (!canInfiniteLoop) {
      return orderedListings.slice(0, target).map((item) => ({ key: item.id, item }));
    }
    const entries = [];
    let round = 0;
    let lastId = null;
    while (entries.length < target) {
      const batch =
        round === 0
          ? orderedListings
          : shuffleWithSeed(filteredListings, PAGE_LOAD_SHUFFLE_SEED + round * 7919, lastId);
      for (let i = 0; i < batch.length && entries.length < target; i += 1) {
        const item = batch[i];
        entries.push({
          key: round === 0 ? item.id : item.id + '-r' + round + '-' + i,
          item
        });
        lastId = item.id;
      }
      round += 1;
    }
    return entries;
  }, [visibleCount, maxTargetCount, orderedListings, filteredListings, canInfiniteLoop]);

  function handleResetFilters() {
    setHasExplicitSort(false);
    setFilters({ type: 'all', category: 'all', q: '', sort: 'newest' });
    setSelectedSchool('all');
    setMaxPrice('');
    setOnlyInStock(false);
    setOnlyKnosPay(false);
  }

  const gridClass = isMobile
    ? mobileGridCols === '2'
      ? 'grid-cols-2 gap-2.5'
      : 'grid-cols-1 gap-3.5'
    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 gap-4 3xl:gap-5';

  const skeletonItems = viewport?.isWideDesktop
    ? [1, 2, 3, 4, 5, 6, 7, 8]
    : [1, 2, 3, 4, 5, 6];

  return (
    <div className="mx-auto max-w-6xl 3xl:max-w-[90rem] 4xl:max-w-[96rem] px-3 sm:px-6 3xl:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
      <section className="space-y-3 sm:space-y-4">
        <div className="relative z-20 rounded-xl bg-surface/95 backdrop-blur-sm p-2.5 sm:p-3 space-y-2.5 sm:space-y-3 shadow-[var(--shadow-sm)]">
          {isMobile && (
            <div className="flex items-center gap-2">
              <DissolveInput
                value={filters.q}
                onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
                onClear={() => setFilters((f) => ({ ...f, q: '' }))}
                placeholder="Tìm sách, slide, DIY, trường..."
                ariaLabel="Tìm kiếm tin đăng"
                leftIcon={<Search className="h-4 w-4 text-muted shrink-0" strokeWidth={1.5} />}
                shellClassName="h-10 flex-1 rounded-lg bg-surfaceAlt px-3 focus-within:bg-accentSoft"
                inputClassName="text-xs text-ink placeholder:text-muted"
              />
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                aria-label="Mở bộ lọc nhanh"
                className={`relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
                  mobileFiltersOpen || hasSecondaryFilter
                    ? 'bg-accentSoft text-accent'
                    : 'bg-surfaceAlt text-ink hover:bg-accentSoft'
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
              {visibleTabs.map((t) => {
                const active = filters.type === t.id;
                const isFavTab = t.id === 'favorites';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, type: t.id }))}
                    className={`relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors duration-150 ease-unslop ${
                      active
                        ? 'text-canvas'
                        : 'bg-surfaceAlt text-secondary hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-active-tab-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-ink"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {isFavTab && (
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            favoritesCount > 0
                              ? 'fill-rose-500 text-rose-500'
                              : active
                                ? 'text-canvas'
                                : 'text-secondary'
                          }`}
                          strokeWidth={1.75}
                        />
                      )}
                      <span>{t.label}</span>
                      {isFavTab && favoritesCount > 0 && (
                        <NumberPopIn
                          value={favoritesCount}
                          prefix="("
                          suffix=")"
                          className={`text-[11px] ${active ? 'text-canvas/85' : 'text-muted'}`}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 ml-auto sm:ml-0">
              {isMobile && (
                <div
                  className="inline-flex h-8 items-center rounded-lg bg-surfaceAlt p-0.5"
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

              <MorphDropdown
                value={filters.sort}
                onChange={(val) => {
                  setHasExplicitSort(true);
                  setFilters((f) => ({ ...f, sort: val }));
                }}
                options={SORT_OPTIONS}
                ariaLabel="Sắp xếp tin đăng"
                align="right"
                icon={ArrowUpDown}
                buttonClassName="h-8 px-2.5 sm:px-3"
              />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {(!isMobile || mobileFiltersOpen) && (
              <motion.div
                key="secondary-filters"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: EASE_CRAFT }}
                className="overflow-visible"
              >
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-surfaceAlt/55 p-2 text-xs">
                  {!isMobile && (
                    <span className="inline-flex items-center gap-1.5 text-muted font-medium mr-1">
                      <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
                      Lọc nhanh
                    </span>
                  )}

                  <MorphDropdown
                    value={selectedSchool}
                    onChange={setSelectedSchool}
                    options={schoolOptions}
                    ariaLabel="Lọc theo trường học"
                    icon={School}
                    className="w-full sm:w-auto"
                    buttonClassName="h-9 sm:h-8 w-full sm:w-auto sm:max-w-[220px] bg-surface"
                  />

                  <DissolveInput
                    type="number"
                    min="0"
                    step="10000"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    onClear={() => setMaxPrice('')}
                    placeholder="Ngân sách tối đa (₫)"
                    ariaLabel="Ngân sách tối đa"
                    shellClassName="h-9 sm:h-8 flex-1 sm:flex-none sm:w-48 rounded-lg bg-surface px-3 focus-within:bg-accentSoft"
                    inputClassName="font-mono text-xs tabular-nums text-ink placeholder:font-sans placeholder:text-muted"
                  />

                  <CraftCheckbox
                    checked={onlyInStock}
                    onChange={setOnlyInStock}
                    label="Còn hàng"
                  />

                  <CraftCheckbox
                    checked={onlyKnosPay}
                    onChange={setOnlyKnosPay}
                    label="Nên dùng KnosPay (>200k)"
                  />

                  <div className="ml-auto flex items-center gap-2">
                    {!loading && (
                      <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-muted">
                        <NumberPopIn
                          value={filteredListings.length}
                          className="font-medium text-ink"
                        />
                        <span>tin phù hợp</span>
                      </span>
                    )}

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
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="listings-skeleton"
              initial={{ opacity: 0.7 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, filter: 'blur(6px)' }}
              transition={{ duration: 0.24, ease: EASE_CRAFT }}
              className={`grid ${gridClass}`}
            >
              {skeletonItems.map((n) => (
                <OrganicSkeletonCard key={n} compact={isMobile && mobileGridCols === '2'} />
              ))}
            </motion.div>
          ) : filteredListings.length === 0 ? (
            <motion.div
              key="listings-empty"
              initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(4px)' }}
              transition={{ duration: 0.24, ease: EASE_CRAFT }}
              className="rounded-xl bg-surface/95 p-8 sm:p-12 text-center space-y-3 shadow-[var(--shadow-sm)]"
            >
              <p className="text-sm font-medium text-ink">
                {filters.type === 'favorites' && !filters.q && !hasSecondaryFilter
                  ? 'Bạn chưa tim sản phẩm nào'
                  : 'Chưa có tin đăng phù hợp bộ lọc hiện tại'}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors duration-150 ease-unslop"
              >
                Xem tất cả tin đăng
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={`listings-grid-${filters.type}-${filters.sort}-${selectedSchool}`}
              initial={{ opacity: 0, y: 6, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(4px)' }}
              transition={{ duration: 0.26, ease: EASE_CRAFT }}
              className={`grid ${gridClass}`}
            >
              {displayedEntries.map(({ key, item }) => (
                <ProductCard
                  key={key}
                  item={item}
                  compact={isMobile && mobileGridCols === '2'}
                  isLiked={isFavorite(item.id)}
                  onSelect={onSelectListing}
                  onContact={onOpenChat}
                  onToggleFavorite={(prod) => {
                    const res = toggleFavorite(prod);
                    if (onNotify && res?.message) onNotify(res.message);
                  }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {!loading && filteredListings.length > 0 && canLoadMore && (
          <div ref={loadMoreRef} className="flex justify-center py-6" aria-hidden="true">
            <div className="inline-flex items-center gap-2 rounded-full bg-surface/90 px-4 py-1.5 text-xs text-muted shadow-[var(--shadow-sm)]">
              <span className="h-1.5 w-1.5 rounded-full bg-brandCoral animate-pulse" />
              <span>Đang tải thêm sản phẩm...</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
