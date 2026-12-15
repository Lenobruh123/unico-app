import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useAnimate, useReducedMotion } from 'motion/react';
import { EASE_CRAFT } from './MotionPrimitives';
import { useStore } from '../context/StoreContext';

const PILL_SPRING = {
  type: 'spring',
  stiffness: 460,
  damping: 34,
  mass: 0.72
};

export default function SqueezePillNav({
  items = [],
  activeId = null,
  followHover = false,
  size = 'sm',
  ariaLabel = 'Điều hướng chính',
  className = ''
}) {
  const { theme } = useStore();
  const isDark = theme === 'dark';
  const reduced = useReducedMotion();
  const [hoveredId, setHoveredId] = useState(null);
  const [pillRect, setPillRect] = useState(null);

  const navRef = useRef(null);
  const itemRefs = useRef({});
  const leaveTimerRef = useRef(null);
  const [pillScope, animatePill] = useAnimate();

  const focusedId = followHover && hoveredId ? hoveredId : activeId;
  const prevFocusedRef = useRef(focusedId);
  const prevLeftRef = useRef(null);

  const clearLeaveTimer = useCallback(() => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearLeaveTimer(), [clearLeaveTimer]);

  const measureFocused = useCallback(() => {
    if (!focusedId) {
      setPillRect(null);
      return null;
    }
    const el = itemRefs.current[focusedId];
    if (!el) return null;
    const next = {
      left: el.offsetLeft,
      width: el.offsetWidth
    };
    setPillRect((prev) => {
      if (prev && prev.left === next.left && prev.width === next.width) return prev;
      return next;
    });
    return next;
  }, [focusedId]);

  useLayoutEffect(() => {
    const next = measureFocused();
    const prevId = prevFocusedRef.current;
    prevFocusedRef.current = focusedId;

    const prevLeft = prevLeftRef.current;
    if (next) {
      prevLeftRef.current = next.left;
    }

    if (reduced || !prevId || !focusedId || prevId === focusedId || !pillScope.current || !next) {
      return;
    }

    const dist = prevLeft !== null ? Math.abs(next.left - prevLeft) : 64;
    const intensity = Math.min(1, Math.max(0.45, dist / 150));
    const sxStretch = 1 + 0.08 * intensity;
    const sySquash = 1 - 0.12 * intensity;

    animatePill(
      pillScope.current,
      {
        scaleX: [1, sxStretch, 0.97, 1.01, 1],
        scaleY: [1, sySquash, 1.04, 0.99, 1]
      },
      {
        duration: 0.3,
        times: [0, 0.28, 0.64, 0.86, 1],
        ease: EASE_CRAFT
      }
    );
  }, [focusedId, items, measureFocused, reduced, animatePill, pillScope]);

  useEffect(() => {
    const el = focusedId ? itemRefs.current[focusedId] : null;
    if (typeof window === 'undefined') return undefined;

    let ro;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureFocused());
      ro.observe(el);
      if (navRef.current) ro.observe(navRef.current);
    }

    window.addEventListener('resize', measureFocused);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measureFocused);
    };
  }, [focusedId, measureFocused]);

  const isMobileDock = size === 'md';

  return (
    <div
      ref={navRef}
      role="navigation"
      aria-label={ariaLabel}
      onMouseEnter={clearLeaveTimer}
      onMouseLeave={() => {
        if (!followHover) return;
        clearLeaveTimer();
        leaveTimerRef.current = setTimeout(() => {
          setHoveredId(null);
        }, 90);
      }}
      className={`relative inline-flex items-center rounded-full transition-colors duration-200 ${
        isDark
          ? 'bg-[#14151D] text-white shadow-[0_8px_24px_rgba(0,0,0,0.24)]'
          : 'bg-surfaceAlt text-ink shadow-[0_2px_10px_rgba(20,20,36,0.06)]'
      } ${isMobileDock ? 'gap-1 p-1.5' : 'gap-0.5 p-1'} ${className}`}
    >
      {pillRect && (
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{ x: pillRect.left, width: pillRect.width }}
          transition={reduced ? { duration: 0.12 } : PILL_SPRING}
          className={`pointer-events-none absolute left-0 z-0 ${
            isMobileDock ? 'top-1.5 bottom-1.5' : 'top-1 bottom-1'
          }`}
        >
          <div
            ref={pillScope}
            style={{ transformOrigin: 'center center' }}
            className={`h-full w-full rounded-full will-change-transform ${
              isDark
                ? 'bg-white shadow-[0_2px_10px_rgba(0,0,0,0.18)]'
                : 'bg-surface shadow-[0_2px_8px_rgba(20,20,36,0.10)]'
            }`}
          />
        </motion.div>
      )}

      {items.map((item) => {
        const Icon = item.icon;
        const isFocused = focusedId === item.id;
        const isCurrentRoute = activeId === item.id;
        const hasBadge = typeof item.badge === 'number' && item.badge > 0;

        return (
          <motion.button
            key={item.id}
            ref={(node) => {
              if (node) itemRefs.current[item.id] = node;
              else delete itemRefs.current[item.id];
            }}
            type="button"
            aria-label={item.ariaLabel || item.label}
            aria-current={isCurrentRoute ? 'page' : undefined}
            onMouseEnter={() => {
              if (!followHover) return;
              clearLeaveTimer();
              setHoveredId(item.id);
            }}
            onFocus={() => {
              if (followHover) setHoveredId(item.id);
            }}
            onClick={() => {
              clearLeaveTimer();
              if (followHover) setHoveredId(null);
              item.onClick?.();
            }}
            whileTap={reduced ? undefined : { scaleX: 1.03, scaleY: 0.94 }}
            className={`group relative z-10 inline-flex shrink-0 items-center justify-center rounded-full select-none outline-none focus-visible:ring-2 ${
              isDark ? 'focus-visible:ring-white/60' : 'focus-visible:ring-ink/30'
            } ${
              isMobileDock
                ? isFocused
                  ? 'h-10 min-w-[6.25rem] px-3.5'
                  : 'h-10 w-10 px-0'
                : isFocused
                  ? 'h-8 min-w-[8rem] px-3.5'
                  : 'h-8 w-8 px-0'
            }`}
          >
            <span
              className={`pointer-events-none inline-flex items-center justify-center transition-colors duration-150 ${
                isFocused
                  ? isDark
                    ? 'text-[#14151D]'
                    : 'text-ink'
                  : isDark
                    ? 'text-white/65 group-hover:text-white'
                    : 'text-secondary group-hover:text-ink'
              }`}
            >
              <span className="relative inline-flex shrink-0 items-center justify-center">
                <Icon
                  className={`${isMobileDock ? 'h-[19px] w-[19px]' : 'h-4 w-4'} ${
                    item.iconClassName || ''
                  }`}
                  strokeWidth={isFocused ? 2.15 : 1.7}
                />
                {hasBadge && !isFocused && (
                  <span
                    className={`absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold tabular-nums text-white ring-2 ${
                      isDark ? 'ring-[#14151D]' : 'ring-[#EEEEF5]'
                    } ${item.badgeTone === 'positive' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </span>

              {isFocused && (
                <motion.span
                  key={`${item.id}-label`}
                  initial={reduced ? false : { opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: reduced ? 0.06 : 0.16, ease: EASE_CRAFT }}
                  className="ml-1.5 inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold tracking-[-0.01em]"
                >
                  <span>{item.label}</span>
                  {hasBadge && (
                    <span
                      className={`inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold tabular-nums text-white ${
                        item.badgeTone === 'positive'
                          ? 'bg-emerald-600'
                          : isDark
                            ? 'bg-[#14151D]'
                            : 'bg-ink'
                      }`}
                    >
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </motion.span>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
