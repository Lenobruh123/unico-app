import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  GraduationCap,
  MapPin,
  School,
  Search,
  Users
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

function classifySchoolLevel(name) {
  const lower = String(name || '').toLowerCase();
  if (lower.includes('thpt') || lower.includes('chuyên') || lower.includes('cấp 3')) {
    return 'thpt';
  }
  return 'uni';
}

export default function SchoolsPage({ onNotify }) {
  const { school: encodedSchool } = useParams();
  const navigate = useNavigate();
  const {
    allListings,
    listings,
    isMobile,
    isFavorite,
    toggleFavorite,
    setFilters,
    setWorkspaceMode
  } = useStore();

  const selectedSchool = encodedSchool ? decodeURIComponent(encodedSchool) : '';
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const pool = allListings.length ? allListings : listings;

  const schoolSummaries = useMemo(() => {
    const map = new Map();
    for (const item of pool) {
      const name = String(item.school || 'Trường HSSV').trim();
      if (!map.has(name)) {
        map.set(name, {
          name,
          level: classifySchoolLevel(name),
          total: 0,
          twoHand: 0,
          service: 0,
          diy: 0,
          sellers: new Set(),
          locations: new Map(),
          minPrice: Infinity
        });
      }
      const entry = map.get(name);
      entry.total += 1;
      if (item.type === 'service') entry.service += 1;
      else if (item.type === 'diy') entry.diy += 1;
      else entry.twoHand += 1;
      if (item.sellerId) entry.sellers.add(item.sellerId);
      if (item.location) {
        entry.locations.set(item.location, (entry.locations.get(item.location) || 0) + 1);
      }
      if (Number(item.price) > 0 && Number(item.price) < entry.minPrice) {
        entry.minPrice = Number(item.price);
      }
    }

    return Array.from(map.values())
      .map((s) => ({
        name: s.name,
        level: s.level,
        total: s.total,
        twoHand: s.twoHand,
        service: s.service,
        diy: s.diy,
        sellerCount: s.sellers.size,
        minPrice: Number.isFinite(s.minPrice) ? s.minPrice : 0,
        topLocations: Array.from(s.locations.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([loc]) => loc)
      }))
      .sort((a, b) => b.total - a.total);
  }, [pool]);

  const filteredSchools = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return schoolSummaries.filter((s) => {
      if (levelFilter !== 'all' && s.level !== levelFilter) return false;
      if (!needle) return true;
      return (
        s.name.toLowerCase().includes(needle) ||
        s.topLocations.some((loc) => loc.toLowerCase().includes(needle))
      );
    });
  }, [schoolSummaries, search, levelFilter]);

  const activeSchoolInfo = useMemo(() => {
    if (!selectedSchool) return null;
    return (
      schoolSummaries.find((s) => s.name.toLowerCase() === selectedSchool.toLowerCase()) || {
        name: selectedSchool,
        level: classifySchoolLevel(selectedSchool),
        total: 0,
        twoHand: 0,
        service: 0,
        diy: 0,
        sellerCount: 0,
        minPrice: 0,
        topLocations: []
      }
    );
  }, [selectedSchool, schoolSummaries]);

  const schoolListings = useMemo(() => {
    if (!selectedSchool) return [];
    return pool.filter((item) => {
      const sameSchool =
        String(item.school || '').trim().toLowerCase() === selectedSchool.trim().toLowerCase();
      if (!sameSchool) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      return true;
    });
  }, [pool, selectedSchool, typeFilter]);

  if (selectedSchool && activeSchoolInfo) {
    return (
      <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/schools"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Tất cả trường nội khu</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setWorkspaceMode('buyer');
              setFilters((f) => ({ ...f, school: activeSchoolInfo.name, type: 'all' }));
              navigate('/');
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-ink hover:border-borderStrong transition-colors"
          >
            <span>Lọc trường này ở Trang chủ</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>

        <section className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-borderSubtle bg-surfaceAlt text-ink">
                {activeSchoolInfo.level === 'thpt' ? (
                  <School className="h-5 w-5" strokeWidth={1.6} />
                ) : (
                  <GraduationCap className="h-5 w-5" strokeWidth={1.6} />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-2xl font-medium text-ink">
                    {activeSchoolInfo.name}
                  </h1>
                  <span className="rounded-full border border-positive/30 bg-positiveSoft px-2.5 py-0.5 text-[11px] font-medium text-positive">
                    Giao nội khu · 0đ ship
                  </span>
                </div>
                <p className="text-xs text-secondary">
                  {activeSchoolInfo.total} tin đăng đang mở · {activeSchoolInfo.sellerCount} người bán HSSV hoạt động
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-lg border border-borderSubtle bg-surfaceAlt px-3 py-1.5 font-mono">
                2hand: <strong>{activeSchoolInfo.twoHand}</strong>
              </span>
              <span className="rounded-lg border border-borderSubtle bg-surfaceAlt px-3 py-1.5 font-mono">
                Dịch vụ: <strong>{activeSchoolInfo.service}</strong>
              </span>
              <span className="rounded-lg border border-borderSubtle bg-surfaceAlt px-3 py-1.5 font-mono">
                DIY: <strong>{activeSchoolInfo.diy}</strong>
              </span>
            </div>
          </div>

          {activeSchoolInfo.topLocations.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1 text-muted">
                <MapPin className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Điểm hẹn phổ biến:</span>
              </span>
              {activeSchoolInfo.topLocations.map((loc) => (
                <span
                  key={loc}
                  className="rounded-full border border-borderSubtle bg-surfaceAlt px-2.5 py-0.5 text-[11px] text-secondary"
                >
                  {loc}
                </span>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `Tất cả (${activeSchoolInfo.total})` },
              { id: '2hand', label: `Đồ 2hand (${activeSchoolInfo.twoHand})` },
              { id: 'service', label: `Dịch vụ (${activeSchoolInfo.service})` },
              { id: 'diy', label: `Góc DIY (${activeSchoolInfo.diy})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  typeFilter === tab.id
                    ? 'border-accent bg-accentSoft text-ink'
                    : 'border-borderSubtle bg-surface text-secondary hover:border-borderStrong'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            to="/sell/new"
            className="inline-flex h-8 items-center rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
          >
            Đăng bán tại trường này
          </Link>
        </div>

        {schoolListings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-borderSubtle bg-surface p-8 text-center text-xs text-secondary space-y-2">
            <p>Chưa có tin đăng nào thuộc phân loại này tại {activeSchoolInfo.name}.</p>
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className="font-medium text-accent hover:underline"
            >
              Xem tất cả tin đăng của trường
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {schoolListings.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                compact={isMobile}
                isLiked={isFavorite(item.id)}
                onSelect={(selected) => navigate(`/listing/${selected.id}`)}
                onToggleFavorite={(toggled) => {
                  const res = toggleFavorite(toggled);
                  if (onNotify && res?.message) onNotify(res.message);
                }}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Quay lại</span>
        </button>
        <Link
          to="/knospay"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-ink hover:border-borderStrong transition-colors"
        >
          <span>An toàn giao dịch KnosPay</span>
        </Link>
      </div>

      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-borderSubtle bg-surfaceAlt px-3 py-1 text-[11px] font-medium text-secondary">
              <Building2 className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>Chợ nội khu theo Trường THPT &amp; Đại học</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-ink pt-1">
              Khám phá theo Trường · Giao tại cổng trường 0đ ship
            </h1>
            <p className="text-xs sm:text-sm text-secondary max-w-2xl">
              Chọn đúng trường của bạn để xem giáo trình, đồ 2hand, quà DIY và dịch vụ từ chính các bạn cùng trường hoặc khu KTX lân cận.
            </p>
          </div>
          <div className="rounded-xl border border-borderSubtle bg-surfaceAlt/60 px-4 py-2.5 text-right">
            <div className="font-mono text-xl font-medium text-ink">{schoolSummaries.length}</div>
            <div className="text-[11px] text-muted">Trường đang hoạt động</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `Tất cả (${schoolSummaries.length})` },
              {
                id: 'thpt',
                label: `THPT (${schoolSummaries.filter((s) => s.level === 'thpt').length})`
              },
              {
                id: 'uni',
                label: `Đại học & CĐ (${schoolSummaries.filter((s) => s.level === 'uni').length})`
              }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLevelFilter(tab.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  levelFilter === tab.id
                    ? 'border-accent bg-accentSoft text-ink'
                    : 'border-borderSubtle bg-surfaceAlt/60 text-secondary hover:border-borderStrong'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="input-shell flex h-9 w-full sm:w-72 items-center gap-2 rounded-lg border border-borderSubtle bg-surfaceAlt px-3">
            <Search className="h-3.5 w-3.5 text-muted shrink-0" strokeWidth={1.6} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên trường hoặc điểm hẹn..."
              className="w-full bg-transparent text-xs text-ink placeholder:text-muted"
            />
          </div>
        </div>
      </section>

      {filteredSchools.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borderSubtle bg-surface p-10 text-center text-xs text-muted">
          Không tìm thấy trường học phù hợp với từ khóa tìm kiếm.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSchools.map((s) => (
            <Link
              key={s.name}
              to={`/campus/${encodeURIComponent(s.name)}`}
              className="group rounded-2xl border border-borderSubtle bg-surface p-5 shadow-[var(--shadow-sm)] hover:border-borderStrong transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-borderSubtle bg-surfaceAlt text-ink">
                    {s.level === 'thpt' ? (
                      <School className="h-4 w-4" strokeWidth={1.6} />
                    ) : (
                      <GraduationCap className="h-4 w-4" strokeWidth={1.6} />
                    )}
                  </div>
                  <span className="rounded-full border border-borderSubtle bg-surfaceAlt px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink">
                    {s.total} tin
                  </span>
                </div>

                <div className="space-y-1">
                  <h2 className="text-sm font-medium text-ink group-hover:text-accent transition-colors">
                    {s.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" strokeWidth={1.6} />
                      {s.sellerCount} người bán
                    </span>
                    {s.minPrice > 0 && (
                      <span className="font-mono">
                        Từ {s.minPrice.toLocaleString('vi-VN')}₫
                      </span>
                    )}
                  </div>
                </div>

                {s.topLocations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {s.topLocations.slice(0, 2).map((loc) => (
                      <span
                        key={loc}
                        className="inline-flex items-center gap-1 rounded-md border border-borderSubtle bg-surfaceAlt/60 px-2 py-0.5 text-[10px] text-secondary truncate max-w-full"
                      >
                        <MapPin className="h-2.5 w-2.5 shrink-0 text-muted" strokeWidth={1.6} />
                        <span className="truncate">{loc}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-borderSubtle pt-3 text-[11px] text-secondary">
                <span>
                  {s.twoHand} 2hand · {s.service} dịch vụ · {s.diy} DIY
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-ink group-hover:text-accent">
                  <span>Xem chợ</span>
                  <ArrowRight className="h-3 w-3" strokeWidth={1.7} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
