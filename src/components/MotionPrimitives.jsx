import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown, Heart, X } from 'lucide-react';

export const EASE_CRAFT = [0.22, 1, 0.36, 1];
export const SPRING_SNAPPY = { type: 'spring', stiffness: 460, damping: 32, mass: 0.8 };
export const SPRING_BOUNCY = { type: 'spring', stiffness: 420, damping: 20, mass: 0.7 };

export function NumberPopIn({ value, prefix = '', suffix = '', className = '' }) {
  const reduced = useReducedMotion();
  const formatted = `${prefix}${value}${suffix}`;
  const chars = Array.from(formatted);

  if (reduced) {
    return <span className={`font-mono tabular-nums ${className}`}>{formatted}</span>;
  }

  return (
    <span className={`inline-flex items-baseline font-mono tabular-nums ${className}`} aria-label={formatted}>
      {chars.map((ch, idx) => (
        <motion.span
          key={`${idx}-${ch}`}
          initial={{ opacity: 0, y: 6, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 0.24,
            delay: Math.min(idx * 0.018, 0.16),
            ease: EASE_CRAFT
          }}
          className="inline-block whitespace-pre"
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}

export function BlurTextSwap({ text, swapKey, className = '' }) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={`relative inline-flex items-center ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={swapKey ?? text}
          initial={{ opacity: 0, y: 3, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -3, filter: 'blur(4px)' }}
          transition={{ duration: 0.2, ease: EASE_CRAFT }}
          className="inline-flex items-center"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function DissolveInput({
  value,
  onChange,
  onClear,
  placeholder,
  ariaLabel,
  type = 'text',
  leftIcon,
  shellClassName = '',
  inputClassName = '',
  min,
  step,
  ...rest
}) {
  const reduced = useReducedMotion();
  const [ghostText, setGhostText] = useState('');
  const [ghostId, setGhostId] = useState(0);
  const inputRef = useRef(null);

  function handleClear() {
    if (!value) return;
    if (!reduced) {
      setGhostText(String(value));
      setGhostId((n) => n + 1);
    }
    if (onClear) {
      onClear();
    } else if (onChange) {
      onChange({ target: { value: '' } });
    }
    inputRef.current?.focus();
  }

  useEffect(() => {
    if (!ghostText) return undefined;
    const t = setTimeout(() => setGhostText(''), 260);
    return () => clearTimeout(t);
  }, [ghostId, ghostText]);

  return (
    <div className={`input-shell relative flex items-center gap-2 ${shellClassName}`}>
      {leftIcon}
      <div className="relative flex-1 min-w-0">
        <input
          ref={inputRef}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-label={ariaLabel}
          min={min}
          step={step}
          className={`w-full bg-transparent ${inputClassName}`}
          {...rest}
        />
        <AnimatePresence>
          {ghostText && !value && (
            <motion.span
              key={ghostId}
              aria-hidden="true"
              initial={{ opacity: 0.85, filter: 'blur(0px)', scale: 1, x: 0 }}
              animate={{ opacity: 0, filter: 'blur(7px)', scale: 0.96, x: 4 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: EASE_CRAFT }}
              className="pointer-events-none absolute inset-0 flex items-center truncate text-ink/80 select-none"
            >
              {ghostText}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {Boolean(value) && (
          <motion.button
            type="button"
            initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.14, ease: EASE_CRAFT }}
            onClick={handleClear}
            aria-label={`Xóa ${ariaLabel || 'nội dung'}`}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink transition-colors"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MorphDropdown({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  buttonClassName = '',
  align = 'left',
  icon: LeftIcon
}) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState(null);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const selected = options.find((opt) => opt.value === value) || options[0];

  const updatePosition = useCallback(() => {
    if (!buttonRef.current || typeof window === 'undefined') return;
    const rect = buttonRef.current.getBoundingClientRect();
    const gap = 6;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const estimatedMenuW = Math.max(rect.width, 220);
    const maxMenuH = Math.min(280, Math.max(160, viewportH - 24));
    const spaceBelow = viewportH - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;
    const openUpward = spaceBelow < 160 && spaceAbove > spaceBelow;

    let left = align === 'right' ? rect.right - estimatedMenuW : rect.left;
    left = Math.max(12, Math.min(left, viewportW - estimatedMenuW - 12));

    setMenuPos({
      left,
      minWidth: Math.min(estimatedMenuW, viewportW - 24),
      maxWidth: viewportW - 24,
      maxHeight: Math.min(maxMenuH, openUpward ? spaceAbove : Math.max(160, spaceBelow)),
      top: openUpward ? undefined : rect.bottom + gap,
      bottom: openUpward ? viewportH - rect.top + gap : undefined,
      openUpward
    });
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();
    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;
    function onDocClick(e) {
      const inTrigger = rootRef.current && rootRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inTrigger && !inMenu) {
        setOpen(false);
      }
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const dropdownMenu = (
    <AnimatePresence>
      {open && menuPos && (
        <motion.div
          ref={menuRef}
          role="listbox"
          aria-label={ariaLabel}
          initial={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.94, y: menuPos.openUpward ? 6 : -6, filter: 'blur(3px)' }
          }
          animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
          exit={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.96, y: menuPos.openUpward ? 4 : -4, filter: 'blur(2px)' }
          }
          transition={{ duration: 0.18, ease: EASE_CRAFT }}
          style={{
            position: 'fixed',
            left: `${menuPos.left}px`,
            top: menuPos.top !== undefined ? `${menuPos.top}px` : undefined,
            bottom: menuPos.bottom !== undefined ? `${menuPos.bottom}px` : undefined,
            minWidth: `${menuPos.minWidth}px`,
            maxWidth: `${menuPos.maxWidth}px`,
            maxHeight: `${menuPos.maxHeight}px`,
            transformOrigin: `${menuPos.openUpward ? 'bottom' : 'top'} ${align === 'right' ? 'right' : 'left'}`
          }}
          className="z-[90] overflow-y-auto rounded-xl bg-surface p-1.5 shadow-[var(--shadow-float)] ring-1 ring-ink/10"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                  active
                    ? 'bg-accentSoft font-medium text-ink'
                    : 'text-secondary hover:bg-surfaceAlt hover:text-ink'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && (
                  <motion.span
                    initial={reduced ? false : { scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRING_SNAPPY}
                    className="shrink-0 text-accent"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </motion.span>
                )}
              </button>
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-between gap-2 rounded-lg bg-surfaceAlt px-3 text-xs font-medium text-ink hover:bg-accentSoft transition-colors duration-150 ease-unslop ${buttonClassName}`}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          {LeftIcon && <LeftIcon className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.6} />}
          <span className="truncate">{selected?.label}</span>
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.18, ease: EASE_CRAFT }}
          className="inline-flex shrink-0 text-muted"
        >
          <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.8} />
        </motion.span>
      </button>

      {typeof document !== 'undefined' ? createPortal(dropdownMenu, document.body) : dropdownMenu}
    </div>
  );
}

export function CraftCheckbox({ checked, onChange, label, className = '' }) {
  const reduced = useReducedMotion();

  return (
    <label
      className={`inline-flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 h-9 sm:h-8 text-xs font-medium transition-colors duration-150 ${
        checked
          ? 'bg-positiveSoft text-positive'
          : 'bg-surfaceAlt text-secondary hover:bg-accentSoft hover:text-ink'
      } ${className}`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <motion.span
        animate={checked && !reduced ? { scale: [1, 1.16, 1] } : { scale: 1 }}
        transition={{ duration: 0.22, ease: EASE_CRAFT }}
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] transition-colors ${
          checked
            ? 'bg-positive text-white'
            : 'bg-surface text-transparent shadow-[var(--shadow-sm)]'
        }`}
      >
        <svg viewBox="0 0 14 14" className="h-3 w-3" fill="none" aria-hidden="true">
          <motion.path
            d="M3 7.3L5.7 10L11.2 4.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: checked ? 1 : 0,
              opacity: checked ? 1 : 0
            }}
            transition={{ duration: reduced ? 0.01 : 0.22, ease: EASE_CRAFT }}
          />
        </svg>
      </motion.span>
      <span className="whitespace-nowrap">{label}</span>
    </label>
  );
}

const LIKE_PARTICLES = [
  { angle: -90, dist: 18, color: '#F43F5E', size: 4 },
  { angle: -45, dist: 20, color: '#FBB040', size: 3.5 },
  { angle: 0, dist: 18, color: '#F57B7B', size: 4 },
  { angle: 45, dist: 19, color: '#F43F5E', size: 3 },
  { angle: 90, dist: 17, color: '#FBB040', size: 3.5 },
  { angle: 135, dist: 20, color: '#F57B7B', size: 3 },
  { angle: 180, dist: 18, color: '#F43F5E', size: 4 },
  { angle: -135, dist: 19, color: '#FBB040', size: 3.5 }
];

export function LikeButton({ liked, onToggle, ariaLabel, compact = false, className = '' }) {
  const reduced = useReducedMotion();
  const [burstKey, setBurstKey] = useState(0);

  function handleClick(e) {
    e.stopPropagation();
    if (!liked && !reduced) {
      setBurstKey((k) => k + 1);
    }
    if (onToggle) onToggle(e);
  }

  return (
    <motion.button
      type="button"
      aria-pressed={liked}
      aria-label={ariaLabel}
      onClick={handleClick}
      whileTap={reduced ? undefined : { scale: 0.84 }}
      className={`relative inline-flex items-center justify-center bg-transparent p-1.5 focus-visible:rounded-full ${className}`}
    >
      <AnimatePresence>
        {burstKey > 0 && liked && !reduced && (
          <span
            key={burstKey}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <motion.span
              initial={{ scale: 0.3, opacity: 0.75 }}
              animate={{ scale: 1.9, opacity: 0 }}
              transition={{ duration: 0.42, ease: EASE_CRAFT }}
              className="absolute h-6 w-6 rounded-full border-2 border-rose-400"
            />
            {LIKE_PARTICLES.map((p, idx) => {
              const rad = (p.angle * Math.PI) / 180;
              const tx = Math.cos(rad) * p.dist;
              const ty = Math.sin(rad) * p.dist;
              return (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{ x: tx, y: ty, scale: 0.15, opacity: 0 }}
                  transition={{ duration: 0.46, ease: EASE_CRAFT }}
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color
                  }}
                  className="absolute rounded-full"
                />
              );
            })}
          </span>
        )}
      </AnimatePresence>

      <motion.span
        animate={
          liked && !reduced
            ? { scale: [1, 1.34, 0.9, 1.08, 1] }
            : { scale: 1 }
        }
        transition={{ duration: 0.42, ease: EASE_CRAFT }}
        className="inline-flex"
      >
        <Heart
          className={`${compact ? 'h-5 w-5' : 'h-[22px] w-[22px]'} transition-colors duration-150 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] ${
            liked
              ? 'fill-rose-500 text-rose-500'
              : 'fill-transparent text-white hover:text-rose-200'
          }`}
          strokeWidth={2}
        />
      </motion.span>
    </motion.button>
  );
}

export function SuccessCheck({ size = 18, className = '' }) {
  const reduced = useReducedMotion();

  return (
    <motion.span
      initial={reduced ? false : { scale: 0.5, opacity: 0, filter: 'blur(4px)' }}
      animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
      transition={SPRING_BOUNCY}
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-positive text-white ${className}`}
    >
      <svg viewBox="0 0 16 16" className="h-[65%] w-[65%]" fill="none" aria-hidden="true">
        <motion.path
          d="M3.2 8.4L6.5 11.5L12.8 4.8"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: reduced ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduced ? 0.01 : 0.28, delay: 0.06, ease: EASE_CRAFT }}
        />
      </svg>
    </motion.span>
  );
}

export function ShakeContainer({ shakeKey = 0, children, className = '' }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      key={shakeKey}
      animate={
        shakeKey > 0 && !reduced
          ? { x: [0, -10, 8.5, -5.5, 3.5, -1.5, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.44, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function OrganicSkeletonCard({ compact = false }) {
  return (
    <div className="overflow-hidden rounded-xl bg-surface/95 shadow-[var(--shadow-sm)] flex flex-col">
      <div className="organic-shimmer aspect-[4/3] w-full bg-surfaceAlt" />
      <div className={`${compact ? 'p-2.5 space-y-2' : 'p-4 space-y-3'}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="organic-shimmer h-4 w-16 rounded-md bg-surfaceAlt" />
          <div className="organic-shimmer h-3.5 w-10 rounded-md bg-surfaceAlt" />
        </div>
        <div className="space-y-1.5">
          <div className="organic-shimmer h-4 w-11/12 rounded-md bg-surfaceAlt" />
          <div className="organic-shimmer h-4 w-2/3 rounded-md bg-surfaceAlt" />
        </div>
        <div className="organic-shimmer h-3 w-3/4 rounded-md bg-surfaceAlt" />
        <div className="flex items-center justify-between rounded-lg bg-surfaceAlt/65 px-2.5 py-2">
          <div className="organic-shimmer h-4 w-20 rounded-md bg-surface" />
          <div className="organic-shimmer h-3 w-12 rounded-md bg-surface" />
        </div>
      </div>
    </div>
  );
}

export function triggerConfettiBurst(origin) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.style.cssText =
    'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  let ox = window.innerWidth * 0.5;
  let oy = window.innerHeight * 0.35;
  if (origin && typeof origin.getBoundingClientRect === 'function') {
    const rect = origin.getBoundingClientRect();
    ox = rect.left + rect.width / 2;
    oy = rect.top + rect.height / 2;
  } else if (origin && typeof origin.x === 'number' && typeof origin.y === 'number') {
    ox = origin.x;
    oy = origin.y;
  }

  const colors = ['#FBB040', '#8CD64F', '#F57B7B', '#38BDF8', '#A78BFA', '#15803D'];
  const particles = Array.from({ length: 44 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
    const speed = 4.2 + Math.random() * 6.8;
    return {
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.2,
      w: 5 + Math.random() * 5,
      h: 3.5 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.24,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1
    };
  });

  const start = performance.now();
  const duration = 1150;

  function frame(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.22;
      p.rot += p.vRot;
      if (elapsed > duration * 0.55) {
        p.alpha = Math.max(0, 1 - (elapsed - duration * 0.55) / (duration * 0.45));
      }
      if (p.alpha > 0.01) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
    }

    if (alive && elapsed < duration + 120) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  }

  requestAnimationFrame(frame);
}
