import { useEffect, useState } from 'react';

export const BREAKPOINTS = {
  compactPhone: 400,
  mobile: 768,
  tablet: 1024
};

const COMPACT_QUERY = '(max-width: 399px)';
const MOBILE_QUERY = '(max-width: 767px)';
const TABLET_QUERY = '(min-width: 768px) and (max-width: 1023px)';
const COARSE_POINTER_QUERY = '(pointer: coarse)';

function detectTouchDevice() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia(COARSE_POINTER_QUERY).matches ||
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  );
}

function readViewportState() {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      deviceType: 'desktop',
      isCompactPhone: false,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      orientation: 'landscape',
      isTouchDevice: false
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const isCompactPhone = window.matchMedia(COMPACT_QUERY).matches;
  const isMobile = window.matchMedia(MOBILE_QUERY).matches;
  const isTablet = window.matchMedia(TABLET_QUERY).matches;
  const isDesktop = !isMobile && !isTablet;
  const deviceType = isMobile ? 'mobile' : isTablet ? 'tablet' : 'desktop';
  const orientation = width > height ? 'landscape' : 'portrait';
  const isTouchDevice = detectTouchDevice();

  return {
    width,
    height,
    deviceType,
    isCompactPhone,
    isMobile,
    isTablet,
    isDesktop,
    orientation,
    isTouchDevice
  };
}

export default function useViewport() {
  const [viewport, setViewport] = useState(readViewportState);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    let rafId = null;
    const syncViewport = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const next = readViewportState();
        document.documentElement.setAttribute('data-viewport', next.deviceType);
        document.documentElement.setAttribute('data-touch', next.isTouchDevice ? 'true' : 'false');
        setViewport((prev) => {
          if (
            prev.width === next.width &&
            prev.height === next.height &&
            prev.deviceType === next.deviceType &&
            prev.orientation === next.orientation &&
            prev.isTouchDevice === next.isTouchDevice
          ) {
            return prev;
          }
          return next;
        });
        rafId = null;
      });
    };

    syncViewport();

    const compactMql = window.matchMedia(COMPACT_QUERY);
    const mobileMql = window.matchMedia(MOBILE_QUERY);
    const tabletMql = window.matchMedia(TABLET_QUERY);
    const pointerMql = window.matchMedia(COARSE_POINTER_QUERY);

    compactMql.addEventListener('change', syncViewport);
    mobileMql.addEventListener('change', syncViewport);
    tabletMql.addEventListener('change', syncViewport);
    pointerMql.addEventListener('change', syncViewport);
    window.addEventListener('resize', syncViewport, { passive: true });
    window.addEventListener('orientationchange', syncViewport, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      compactMql.removeEventListener('change', syncViewport);
      mobileMql.removeEventListener('change', syncViewport);
      tabletMql.removeEventListener('change', syncViewport);
      pointerMql.removeEventListener('change', syncViewport);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  return viewport;
}
