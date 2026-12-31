import { useEffect, useMemo, useState } from'react';
import { Link, useNavigate, useParams } from'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  GraduationCap,
  MapPin,
  School,
  Search,
  Users
} from'lucide-react';
import { useStore } from'../context/StoreContext';
import ProductCard from'../components/ProductCard';

function classifySchoolLevel(name) {
  const lower = String(name ||'').toLowerCase();
  if (lower.includes('thpt') || lower.includes('chuyên') || lower.includes('cấp 3')) {
    return'thpt';
  }
  return'uni';
}

import { getSchoolTheme } from '../data/schoolThemes';

function SchoolLogo({ name, level, theme, size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [theme?.logo]);
  const frameSize =
    size === 'lg'
      ? 'h-16 w-16 sm:h-20 sm:w-20 rounded-full p-2.5 ring-4 ring-surface'
      : 'h-14 w-14 rounded-full p-2 ring-2 ring-surface';
  const iconSize = size === 'lg' ? 'h-7 w-7' : 'h-6 w-6';

  return (
    <div
      className={`relative z-10 flex shrink-0 items-center justify-center bg-white shadow-md overflow-hidden ${frameSize}`}
    >
      {theme?.logo && !imgFailed ? (
        <img
          src={theme.logo}
          alt={`Logo ${name}`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : level === 'thpt' ? (
        <School className={`${iconSize} text-slate-700`} strokeWidth={1.6} />
      ) : (
        <GraduationCap className={`${iconSize} text-slate-700`} strokeWidth={1.6} />
      )}
    </div>
  );
}

export default function SchoolsPage({ onOpenChat, onNotify }) {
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

  const selectedSchool = useMemo(() => {
    if (!encodedSchool) return '';
    try {
      return decodeURIComponent(encodedSchool);
    } catch {
      return encodedSchool;
    }
  }, [encodedSchool]);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const pool = allListings.length ? allListings : listings;

  const schoolSummaries = useMemo(() => {
    const map = new Map();
    for (const item of pool) {
      const name = String(item.school ||'Trường HSSV').trim();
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
      if (item.type ==='service') entry.service += 1;
      else if (item.type ==='diy') entry.diy += 1;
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
    const norm = (str) =>
      String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd');
    const needle = norm(search).trim();
    return schoolSummaries.filter((s) => {
      if (levelFilter !=='all'&& s.level !== levelFilter) return false;
      if (!needle) return true;
      return (
        norm(s.name).includes(needle) ||
        s.topLocations.some((loc) => norm(loc).includes(needle))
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
        String(item.school ||'').trim().toLowerCase() === selectedSchool.trim().toLowerCase();
      if (!sameSchool) return false;
      if (typeFilter !=='all'&& item.type !== typeFilter) return false;
      return true;
    });
  }, [pool, selectedSchool, typeFilter]);

  if (selectedSchool && activeSchoolInfo) {
    const activeTheme = getSchoolTheme(activeSchoolInfo.name, activeSchoolInfo.level);
    return (
      <div className="w-full py-1 sm:py-2 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/schools"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-secondary hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Tất cả trường nội khu</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setWorkspaceMode('buyer');
              setFilters((f) => ({ ...f, school: activeSchoolInfo.name, type: 'all'}));
              navigate('/');
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink transition-colors"
          >
            <span>Lọc trường này ở Trang chủ</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>

        <section className="overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-sm)]">
          <div
            className="relative h-24 sm:h-28 w-full px-5 sm:px-6 pt-4 flex items-start justify-end overflow-hidden"
            style={{ background: activeTheme.gradient }}
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(255,255,255,0.24),transparent_55%)]" />
            <span className="relative z-10 rounded-full bg-white/90 dark:bg-slate-950/75 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 shadow-sm">
              Giao nội khu · 0đ ship
            </span>
          </div>

          <div className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4 -mt-9 sm:-mt-10">
              <div className="flex items-end gap-3.5 sm:gap-4">
                <SchoolLogo
                  name={activeSchoolInfo.name}
                  level={activeSchoolInfo.level}
                  theme={activeTheme}
                  size="lg"
                />
                <div className="space-y-0.5 pt-10 sm:pt-11">
                  <h1 className="text-lg sm:text-2xl font-medium text-ink leading-tight">
                    {activeSchoolInfo.name}
                  </h1>
                  <p className="text-xs text-secondary">
                    {activeSchoolInfo.total} tin đăng đang mở · {activeSchoolInfo.sellerCount} người bán HSSV hoạt động
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-lg bg-surfaceAlt px-3 py-1.5 font-mono">
                  2hand: <strong>{activeSchoolInfo.twoHand}</strong>
                </span>
                <span className="rounded-lg bg-surfaceAlt px-3 py-1.5 font-mono">
                  Dịch vụ: <strong>{activeSchoolInfo.service}</strong>
                </span>
                <span className="rounded-lg bg-surfaceAlt px-3 py-1.5 font-mono">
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
                    className="rounded-full bg-surfaceAlt px-2.5 py-0.5 text-[11px] text-secondary"
                  >
                    {loc}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label:`Tất cả (${activeSchoolInfo.total})`},
              { id: '2hand', label:`Đồ 2hand (${activeSchoolInfo.twoHand})`},
              { id: 'service', label:`Dịch vụ (${activeSchoolInfo.service})`},
              { id: 'diy', label:`Góc DIY (${activeSchoolInfo.diy})`}
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  typeFilter === tab.id
                    ? 'bg-accentSoft text-ink'
                    : 'bg-surface text-secondary'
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
          <div className="rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-8 text-center text-xs text-secondary space-y-2">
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
                onContact={onOpenChat}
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
    <div className="w-full py-1 sm:py-2 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-secondary hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Quay lại</span>
        </button>
        <Link
          to="/knospay"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-ink transition-colors"
        >
          <span>An toàn giao dịch KnosPay</span>
        </Link>
      </div>

      <section className="rounded-2xl bg-surface p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-surfaceAlt px-3 py-1 text-[11px] font-medium text-secondary">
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
          <div className="rounded-xl bg-surfaceAlt/60 px-4 py-2.5 text-right">
            <div className="font-mono text-xl font-medium text-ink">{schoolSummaries.length}</div>
            <div className="text-[11px] text-muted">Trường đang hoạt động</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label:`Tất cả (${schoolSummaries.length})`},
              {
                id: 'thpt',
                label:`THPT (${schoolSummaries.filter((s) => s.level ==='thpt').length})`
              },
              {
                id: 'uni',
                label:`Đại học & CĐ (${schoolSummaries.filter((s) => s.level ==='uni').length})`
              }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLevelFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  levelFilter === tab.id
                    ? 'bg-accentSoft text-ink'
                    : 'bg-surfaceAlt/60 text-secondary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="input-shell flex h-9 w-full sm:w-72 items-center gap-2 rounded-lg bg-surfaceAlt px-3">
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
        <div className="rounded-2xl bg-surface/95 shadow-[var(--shadow-sm)] p-10 text-center text-xs text-muted">
          Không tìm thấy trường học phù hợp với từ khóa tìm kiếm.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSchools.map((s) => {
            const theme = getSchoolTheme(s.name, s.level);
            return (
              <Link
                key={s.name}
                to={`/campus/${encodeURIComponent(s.name)}`}
                className="group overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] transition-all flex flex-col justify-between"
              >
                <div>
                  <div
                    className="relative h-20 w-full px-5 pt-3.5 flex items-start justify-end overflow-hidden"
                    style={{ background: theme.gradient }}
                  >
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(255,255,255,0.24),transparent_55%)]" />
                    <span className="relative z-10 rounded-full bg-white/90 dark:bg-slate-950/75 backdrop-blur-sm px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-900 dark:text-white shadow-sm">
                      {s.total} tin
                    </span>
                  </div>

                  <div className="-mt-7 px-5">
                    <SchoolLogo name={s.name} level={s.level} theme={theme} size="md" />
                  </div>

                  <div className="px-5 pt-3 space-y-3">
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
                            className="inline-flex items-center gap-1 rounded-md bg-surfaceAlt/60 px-2 py-0.5 text-[10px] text-secondary truncate max-w-full"
                          >
                            <MapPin className="h-2.5 w-2.5 shrink-0 text-muted" strokeWidth={1.6} />
                            <span className="truncate">{loc}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between px-5 pt-4 pb-5 text-[11px] text-secondary">
                  <span>
                    {s.twoHand} 2hand · {s.service} dịch vụ · {s.diy} DIY
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-ink group-hover:text-accent">
                    <span>Xem chợ</span>
                    <ArrowRight className="h-3 w-3" strokeWidth={1.7} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
