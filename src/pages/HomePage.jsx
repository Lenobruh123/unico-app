import SearchBarWithDropdown from '../components/SearchBarWithDropdown';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  SlidersHorizontal,
  RotateCcw,
  LayoutGrid,
  Rows3,
  Heart,
  School,
  ArrowUpDown,
  Clock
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
const PINNED_NEW_COUNT = 8;
const BATCH_SIZE = 24;

function sortByNewest(items) {
  return items
    .map((item, idx) => ({
      item,
      idx,
      ts: item?.createdAt ? Date.parse(item.createdAt) || 0 : 0
    }))
    .sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : a.idx - b.idx))
    .map((entry) => entry.item);
}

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
    recentlyViewedListings,
    clearRecentlyViewed,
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
  const selectedSchool = filters.school || 'all';
  const setSelectedSchool = (val) => setFilters((f) => ({ ...f, school: val || 'all' }));
  const [maxPrice, setMaxPrice] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyKnosPay, setOnlyKnosPay] = useState(false);
  const [mobileGridCols, setMobileGridCols] = useState('2');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [hasExplicitSort, setHasExplicitSort] = useState(false);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const baseListings = allListings.length ? allListings : listings;

  const schoolOptions = useMemo(() => {
    const set = new Set(baseListings.map((i) => i.school).filter(Boolean));
    return [
      { value: 'all', label: 'Tất cả trường HSSV' },
      ...Array.from(set).map((school) => ({ value: school, label: school }))
    ];
  }, [baseListings]);

  const campusMetrics = useMemo(() => {
    const schools = new Set();
    let twoHand = 0;
    let service = 0;
    let diy = 0;
    for (const item of baseListings) {
      if (item.school) schools.add(item.school);
      if (item.type === 'service') service += 1;
      else if (item.type === 'diy') diy += 1;
      else twoHand += 1;
    }
    return {
      schoolsCount: schools.size,
      twoHand,
      service,
      diy
    };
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

  const { orderedListings, pinnedNewIds } = useMemo(() => {
    if (filteredListings.length === 0) {
      return { orderedListings: [], pinnedNewIds: new Set() };
    }
    if (filters.sort !== 'newest') {
      return { orderedListings: filteredListings, pinnedNewIds: new Set() };
    }
    const newestSorted = sortByNewest(filteredListings);
    const pinned = newestSorted.slice(0, PINNED_NEW_COUNT);
    const pinnedIds = new Set(pinned.map((item) => item.id));
    if (!useRandomOrder || newestSorted.length <= PINNED_NEW_COUNT + 1) {
      return { orderedListings: newestSorted, pinnedNewIds: pinnedIds };
    }
    const restShuffled = shuffleWithSeed(newestSorted.slice(PINNED_NEW_COUNT), PAGE_LOAD_SHUFFLE_SEED);
    return {
      orderedListings: [...pinned, ...restShuffled],
      pinnedNewIds: pinnedIds
    };
  }, [filteredListings, filters.sort, useRandomOrder]);

  const maxTargetCount = orderedListings.length;
  const remainingCount = Math.max(0, maxTargetCount - visibleCount);
  const canLoadMore = remainingCount > 0;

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


  const displayedEntries = useMemo(() => {
    const target = Math.min(visibleCount, maxTargetCount);
    if (target <= 0 || orderedListings.length === 0) return [];
    return orderedListings.slice(0, target).map((item) => ({ key: item.id, item }));
  }, [visibleCount, maxTargetCount, orderedListings]);

  function handleResetFilters() {
    setHasExplicitSort(false);
    setFilters({ type: 'all', category: 'all', school: 'all', q: '', sort: 'newest' });
    setMaxPrice('');
    setOnlyInStock(false);
    setOnlyKnosPay(false);
  }

  const gridClass = isMobile
    ? mobileGridCols === '2'
      ? 'grid-cols-2 gap-2.5'
      : 'grid-cols-1 gap-3.5'
    : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4';

  const skeletonItems = viewport?.isWideDesktop
    ? [1, 2, 3, 4, 5, 6, 7, 8]
    : [1, 2, 3, 4, 5, 6];

  return (
    <div className="w-full py-1 sm:py-2 space-y-5 sm:space-y-6">
      <section className="space-y-3 sm:space-y-4">
        <div className="relative z-20 rounded-xl bg-surface border border-borderSubtle p-2.5 sm:p-3 space-y-2.5 sm:space-y-3 shadow-[var(--shadow-sm)]">
          {isMobile && (
            <div className="flex items-center gap-2">
              <SearchBarWithDropdown
                variant="mobile"
                wrapperClassName="flex-1 min-w-0"
                placeholder="Tìm sách, slide, DIY, trường..."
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

        {!loading && baseListings.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1 text-[11px] sm:text-xs text-muted">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-medium text-secondary">
                {campusMetrics.schoolsCount} trường HSSV
              </span>
              <span className="text-muted/50 select-none" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, type: f.type === '2hand' ? 'all' : '2hand' }))}
                className={`inline-flex items-center gap-1.5 transition-colors hover:text-ink ${
                  filters.type === '2hand' ? 'font-medium text-ink' : ''
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-brandGreen shrink-0" aria-hidden="true" />
                <span className="font-mono tabular-nums">{campusMetrics.twoHand}</span>
                <span>2hand tái sử dụng</span>
              </button>
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, type: f.type === 'service' ? 'all' : 'service' }))}
                className={`inline-flex items-center gap-1.5 transition-colors hover:text-ink ${
                  filters.type === 'service' ? 'font-medium text-ink' : ''
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-brandAmber shrink-0" aria-hidden="true" />
                <span className="font-mono tabular-nums">{campusMetrics.service}</span>
                <span>dịch vụ HSSV</span>
              </button>
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, type: f.type === 'diy' ? 'all' : 'diy' }))}
                className={`inline-flex items-center gap-1.5 transition-colors hover:text-ink ${
                  filters.type === 'diy' ? 'font-medium text-ink' : ''
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-brandCoral shrink-0" aria-hidden="true" />
                <span className="font-mono tabular-nums">{campusMetrics.diy}</span>
                <span>góc DIY</span>
              </button>
            </div>
            <span className="hidden lg:inline text-[11px] text-muted">
              Kinh tế tuần hoàn học đường · Bảo vệ KnosPay &gt;200k
            </span>
          </div>
        )}

        {loading ? (
          <div className={`grid ${gridClass}`}>
            {skeletonItems.map((n) => (
              <OrganicSkeletonCard key={n} compact={isMobile && mobileGridCols === '2'} />
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="rounded-xl bg-surface/95 p-8 sm:p-12 text-center space-y-3 shadow-[var(--shadow-sm)]">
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
          </div>
        ) : (
          <div className={`grid ${gridClass}`}>
            {displayedEntries.map(({ key, item }) => (
              <ProductCard
                key={key}
                item={item}
                compact={isMobile && mobileGridCols === '2'}
                isNew={pinnedNewIds.has(item.id)}
                isLiked={isFavorite(item.id)}
                onSelect={onSelectListing}
                onContact={onOpenChat}
                onToggleFavorite={(prod) => {
                  const res = toggleFavorite(prod);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
              />
            ))}
          </div>
        )}

        {!loading && filteredListings.length > 0 && canLoadMore && (
          <div className="flex justify-center pt-5 pb-2">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => Math.min(maxTargetCount, prev + BATCH_SIZE))}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-borderSubtle bg-surface px-7 py-2.5 text-[13px] font-medium text-ink shadow-[var(--shadow-sm)] transition-colors duration-150 ease-unslop hover:border-borderStrong hover:bg-surfaceAlt active:scale-[0.99]"
            >
              <span>Hiện thêm sản phẩm</span>
            </button>
          </div>
        )}
      </section>

      {!loading && recentlyViewedListings.length > 0 && (
        <section className="mt-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-ink">
              <Clock className="h-4 w-4 text-muted" strokeWidth={1.6} />
              <span>Đã xem gần đây</span>
              <span className="font-mono text-[11px] text-muted tabular-nums">
                ({recentlyViewedListings.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                clearRecentlyViewed();
                onNotify?.('Đã xóa lịch sử sản phẩm đã xem');
              }}
              className="text-[11px] font-medium text-muted hover:text-ink transition-colors"
            >
              Xóa lịch sử
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory">
            {recentlyViewedListings.slice(0, 8).map((recent) => (
              <div key={`recent-${recent.id}`} className="w-44 sm:w-52 shrink-0 snap-start">
                <ProductCard
                  item={recent}
                  compact
                  isLiked={isFavorite(recent.id)}
                  onSelect={onSelectListing}
                  onContact={onOpenChat}
                  onToggleFavorite={(prod) => {
                    const res = toggleFavorite(prod);
                    if (onNotify && res?.message) onNotify(res.message);
                  }}
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
