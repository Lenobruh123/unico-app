import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Clock,
  Search,
  TrendingUp,
  X,
  ArrowUpRight,
  Trash2,
  Package
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DissolveInput, EASE_CRAFT } from './MotionPrimitives';
import SchoolLogoBadge from './SchoolLogoBadge';

const HISTORY_KEY = 'unico_search_history_v1';
const HISTORY_EVENT = 'unico-search-history-updated';
const MAX_HISTORY = 8;

const CANDIDATE_KEYWORDS = [
  'Giáo trình',
  'Casio',
  'Tai nghe',
  'Bàn phím',
  'Chuột',
  'Slide',
  'Gia sư',
  'Móc len',
  'Đèn học',
  'Sách',
  'iPad',
  'Balo',
  'Gimbal',
  'Loa',
  'Áo',
  'Vở'
];

function normalizeVN(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function readHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string' && x.trim()) : [];
  } catch {
    return [];
  }
}

function writeHistory(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_HISTORY)));
    window.dispatchEvent(new Event(HISTORY_EVENT));
  } catch {
    // ignore storage errors
  }
}

function pushHistoryTerm(term) {
  const clean = String(term || '').trim();
  if (!clean) return;
  const norm = normalizeVN(clean);
  const prev = readHistory().filter((item) => normalizeVN(item) !== norm);
  writeHistory([clean, ...prev].slice(0, MAX_HISTORY));
}

export default function SearchBarWithDropdown({
  variant = 'desktop',
  wrapperClassName = '',
  shellClassName = '',
  placeholder = 'Tìm sách, slide, DIY hoặc trường'
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { filters, setFilters, setWorkspaceMode, allListings, listings } = useStore();

  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState(() => readHistory());
  const containerRef = useRef(null);

  const pool = allListings?.length ? allListings : listings || [];
  const query = String(filters.q || '');
  const trimmedQuery = query.trim();
  const normQuery = normalizeVN(trimmedQuery);

  useEffect(() => {
    const sync = () => setHistory(readHistory());
    window.addEventListener(HISTORY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(HISTORY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  // Popular keywords verified against actual listings
  const popularKeywords = useMemo(() => {
    if (!pool.length) return ['Giáo trình', 'Casio', 'Slide', 'Gia sư', 'Móc len', 'Tai nghe'];
    const scored = [];
    for (const kw of CANDIDATE_KEYWORDS) {
      const nkw = normalizeVN(kw);
      const count = pool.filter(
        (item) =>
          normalizeVN(item.title).includes(nkw) ||
          normalizeVN(item.category).includes(nkw) ||
          normalizeVN(item.description).includes(nkw)
      ).length;
      if (count > 0) scored.push({ kw, count });
    }
    scored.sort((a, b) => b.count - a.count);
    const result = scored.slice(0, 8).map((x) => x.kw);
    if (result.length < 6) {
      const catCounts = new Map();
      pool.forEach((i) => {
        if (i.category) catCounts.set(i.category, (catCounts.get(i.category) || 0) + 1);
      });
      Array.from(catCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .forEach(([cat]) => {
          if (result.length < 8 && !result.some((r) => normalizeVN(r) === normalizeVN(cat))) {
            result.push(cat);
          }
        });
    }
    return result;
  }, [pool]);

  // Top schools by listing count
  const schoolStats = useMemo(() => {
    const map = new Map();
    for (const item of pool) {
      const name = String(item.school || '').trim();
      if (!name) continue;
      map.set(name, (map.get(name) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [pool]);

  const topSchools = useMemo(() => schoolStats.slice(0, 4), [schoolStats]);

  // Autocomplete results when typing
  const matchedSchools = useMemo(() => {
    if (!normQuery) return [];
    return schoolStats.filter((s) => normalizeVN(s.name).includes(normQuery)).slice(0, 3);
  }, [schoolStats, normQuery]);

  const matchedKeywords = useMemo(() => {
    if (!normQuery) return [];
    const set = new Set();
    const list = [];
    const add = (label) => {
      const clean = String(label || '').trim();
      const n = normalizeVN(clean);
      if (!clean || n === normQuery || set.has(n)) return;
      set.add(n);
      list.push(clean);
    };
    popularKeywords.forEach((kw) => {
      if (normalizeVN(kw).includes(normQuery)) add(kw);
    });
    pool.forEach((item) => {
      if (list.length >= 4) return;
      if (item.category && normalizeVN(item.category).includes(normQuery)) add(item.category);
    });
    history.forEach((h) => {
      if (list.length >= 4) return;
      if (normalizeVN(h).includes(normQuery)) add(h);
    });
    return list.slice(0, 4);
  }, [normQuery, popularKeywords, pool, history]);

  const matchedProducts = useMemo(() => {
    if (!normQuery) return [];
    return pool
      .filter((item) => {
        const haystack = normalizeVN(
          `${item.title || ''} ${item.school || ''} ${item.category || ''} ${item.sellerName || ''}`
        );
        return haystack.includes(normQuery);
      })
      .slice(0, 5);
  }, [pool, normQuery]);

  function applySearch(term, { close = true, save = true } = {}) {
    const clean = String(term || '').trim();
    if (save && clean) pushHistoryTerm(clean);
    setFilters((f) => ({ ...f, q: clean }));
    setWorkspaceMode('buyer');
    if (location.pathname !== '/') navigate('/');
    if (close) setOpen(false);
  }

  function handleRemoveHistory(term, e) {
    e.stopPropagation();
    const norm = normalizeVN(term);
    writeHistory(history.filter((h) => normalizeVN(h) !== norm));
  }

  function handleClearAllHistory(e) {
    e.stopPropagation();
    writeHistory([]);
  }

  function handleSelectSchool(schoolName) {
    pushHistoryTerm(schoolName);
    setOpen(false);
    navigate(`/campus/${encodeURIComponent(schoolName)}`);
  }

  function handleSelectProduct(item) {
    if (trimmedQuery) pushHistoryTerm(trimmedQuery);
    setOpen(false);
    navigate(`/listing/${item.id}`);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      applySearch(query, { close: true, save: Boolean(trimmedQuery) });
    } else if (e.key === 'Escape') {
      setOpen(false);
      e.currentTarget.blur();
    }
  }

  const defaultShell =
    variant === 'mobile'
      ? 'h-10 flex-1 rounded-lg bg-surfaceAlt px-3 focus-within:bg-accentSoft'
      : 'h-9 w-full rounded-full bg-surfaceAlt px-4 transition-colors duration-150 ease-unslop focus-within:bg-accentSoft';

  const hasMatches =
    matchedSchools.length > 0 || matchedKeywords.length > 0 || matchedProducts.length > 0;

  return (
    <div ref={containerRef} className={`relative ${wrapperClassName}`}>
      <DissolveInput
        value={query}
        onChange={(e) => {
          const val = e.target.value;
          setFilters((f) => ({ ...f, q: val }));
          setWorkspaceMode('buyer');
          if (!open) setOpen(true);
          if (location.pathname !== '/') navigate('/');
        }}
        onClear={() => {
          setFilters((f) => ({ ...f, q: '' }));
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        placeholder={placeholder}
        ariaLabel="Tìm kiếm tin đăng"
        leftIcon={<Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />}
        shellClassName={shellClassName || defaultShell}
        inputClassName="text-xs text-ink placeholder:text-muted"
      />

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.16, ease: EASE_CRAFT }}
            onMouseDown={(e) => e.preventDefault()}
            className="absolute left-0 right-0 top-full mt-1.5 z-50 overflow-hidden rounded-2xl bg-surface shadow-[0_14px_38px_-10px_rgba(15,23,42,0.28)] ring-1 ring-black/[0.08] dark:ring-white/10 max-h-[72vh] overflow-y-auto"
          >
            {!trimmedQuery ? (
              <div className="divide-y divide-black/5 dark:divide-white/[0.08]">
                {history.length > 0 && (
                  <div className="p-3 space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-medium text-muted">
                        Lịch sử tìm kiếm
                      </span>
                      <button
                        type="button"
                        onClick={handleClearAllHistory}
                        className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink transition-colors"
                      >
                        <Trash2 className="h-3 w-3" strokeWidth={1.6} />
                        <span>Xóa tất cả</span>
                      </button>
                    </div>
                    <div className="space-y-0.5">
                      {history.map((term) => (
                        <div
                          key={term}
                          onClick={() => applySearch(term)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') applySearch(term);
                          }}
                          className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs text-ink hover:bg-surfaceAlt cursor-pointer transition-colors"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.6} />
                            <span className="truncate">{term}</span>
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleRemoveHistory(term, e)}
                            aria-label={`Xóa ${term}`}
                            className="rounded-md p-1 text-muted opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 hover:text-ink transition-all"
                          >
                            <X className="h-3 w-3" strokeWidth={1.8} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-muted">
                    <TrendingUp className="h-3.5 w-3.5 text-[#D94848] dark:text-[#FF8282]" strokeWidth={1.8} />
                    <span>Đề xuất tìm kiếm</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-0.5">
                    {popularKeywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => applySearch(kw)}
                        className="inline-flex items-center gap-1 rounded-full bg-surfaceAlt px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-accentSoft hover:text-accent transition-colors"
                      >
                        <span>{kw}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {topSchools.length > 0 && (
                  <div className="p-3 space-y-2">
                    <div className="px-1 text-[11px] font-medium text-muted">
                      Trường đang sôi nổi
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {topSchools.map((s) => (
                        <button
                          key={s.name}
                          type="button"
                          onClick={() => handleSelectSchool(s.name)}
                          className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-ink hover:bg-surfaceAlt transition-colors"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <SchoolLogoBadge school={s.name} size="sm" />
                            <span className="truncate font-medium">{s.name}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-muted">
                            {s.count} tin
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="divide-y divide-black/5 dark:divide-white/[0.08]">
                <button
                  type="button"
                  onClick={() => applySearch(trimmedQuery)}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs text-ink hover:bg-surfaceAlt transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Search className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.8} />
                    <span className="truncate">
                      Tìm kiếm <strong className="font-semibold">“{trimmedQuery}”</strong>
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] text-muted">Enter ↵</span>
                </button>

                {matchedSchools.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-1.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                      Trường học
                    </div>
                    {matchedSchools.map((s) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => handleSelectSchool(s.name)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-ink hover:bg-surfaceAlt transition-colors"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <SchoolLogoBadge school={s.name} size="sm" />
                          <span className="truncate font-medium">{s.name}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0 font-mono text-[10px] text-muted">
                          {s.count} tin
                          <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedKeywords.length > 0 && (
                  <div className="p-2.5 space-y-0.5">
                    <div className="px-1.5 pb-0.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                      Từ khóa gợi ý
                    </div>
                    {matchedKeywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => applySearch(kw)}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-ink hover:bg-surfaceAlt transition-colors"
                      >
                        <Search className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.6} />
                        <span className="truncate">{kw}</span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedProducts.length > 0 && (
                  <div className="p-2.5 space-y-1">
                    <div className="px-1.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                      Sản phẩm &amp; dịch vụ khớp
                    </div>
                    {matchedProducts.map((item) => {
                      const firstImg = item.images?.[0];
                      const thumb =
                        (typeof firstImg === 'string' ? firstImg : firstImg?.url) ||
                        item.image;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectProduct(item)}
                          className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-surfaceAlt transition-colors"
                        >
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surfaceAlt flex items-center justify-center">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={item.title}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-muted" strokeWidth={1.5} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-medium text-ink">
                              {item.title}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-muted mt-0.5">
                              <SchoolLogoBadge school={item.school} size="xs" />
                              <span className="truncate">{item.school}</span>
                            </div>
                          </div>
                          <div className="shrink-0 font-mono text-xs font-semibold text-[#D94848] dark:text-[#FF8282]">
                            {Number(item.price || 0).toLocaleString('vi-VN')}₫
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {!hasMatches && (
                  <div className="px-3.5 py-4 text-center text-xs text-muted">
                    Không có gợi ý khớp — nhấn Enter để tìm toàn bộ tin đăng.
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
