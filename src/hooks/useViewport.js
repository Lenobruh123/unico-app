import { useEffect, useState } from 'react';

export const BREAKPOINTS = {
  compactPhone: 350,
  mobile: 768,
  tablet: 1024,
  wideDesktop: 1800,
  ultraWideDesktop: 2400
};

const COMPACT_QUERY = '(max-width: 349px)';
const MOBILE_QUERY = '(max-width: 767px)';
const TABLET_QUERY = '(min-width: 768px) and (max-width: 1023px)';
const COARSE_POINTER_QUERY = '(pointer: coarse)';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Tính toán tỉ lệ scale UI dựa trên độ phân giải (width, height) và tỉ lệ màn hình (aspect ratio).
 * - Màn hình độ phân giải cao (FHD / 2K / 4K): scale lên mượt mà (tới ~1.44x)
 * - Màn hình nhỏ (laptop 1280x720, 1366x768, tablet, điện thoại nhỏ): giảm tỉ lệ xuống (~0.84x - 0.94x)
 * - Màn hình siêu rộng (ultrawide) hoặc chiều cao thấp: cân bằng theo chiều cao để tránh phình to
 */
export function computeUiScale(width, height, deviceType) {
  const safeWidth = Math.max(320, Number(width) || 1280);
  const safeHeight = Math.max(320, Number(height) || 800);
  const aspectRatio = safeWidth / safeHeight;

  let scale = 1;

  if (deviceType === 'mobile') {
    // Chuẩn tham chiếu điện thoại hiện đại ~390px
    const widthFactor = safeWidth / 390;
    const heightFactor = safeHeight / 780;
    const isLandscapePhone = aspectRatio > 1.2;

    if (isLandscapePhone) {
      scale = clamp(Math.min(widthFactor, heightFactor * 1.12), 0.84, 0.96);
    } else {
      scale = clamp(0.75 * widthFactor + 0.25 * clamp(heightFactor, 0.85, 1.08), 0.85, 1.04);
    }
  } else if (deviceType === 'tablet') {
    // Chuẩn tham chiếu tablet ~960px
    const widthFactor = safeWidth / 960;
    const heightFactor = safeHeight / 760;
    scale = clamp(0.7 * widthFactor + 0.3 * heightFactor, 0.88, 1.02);
  } else {
    // Desktop / Laptop: chuẩn tham chiếu 1440 x 900 (16:10)
    const widthFactor = safeWidth / 1440;
    const heightFactor = safeHeight / 900;

    // Nếu màn hình siêu rộng (ultrawide > 2.0) hoặc quá thấp, ưu tiên giới hạn theo chiều cao
    const aspectDampener = aspectRatio > 2.05 ? 0.45 : aspectRatio < 1.35 ? 0.8 : 0.65;
    const blended = widthFactor * aspectDampener + heightFactor * (1 - aspectDampener);

    // Giảm độ dốc nhẹ khi phóng to để 4K sắc nét, dễ đọc mà không quá khổng lồ
    if (blended >= 1) {
      scale = 1 + (blended - 1) * 0.52;
    } else {
      scale = 1 - (1 - blended) * 0.72;
    }

    scale = clamp(scale, 0.86, 1.44);
  }

  const roundedScale = Math.round(scale * 1000) / 1000;
  const rootFontSize = Math.round(16 * roundedScale * 100) / 100;
  const aspectBucket =
    aspectRatio >= 2.05
      ? 'ultrawide'
      : aspectRatio >= 1.5
        ? 'wide'
        : aspectRatio >= 1.05
          ? 'standard'
          : 'portrait';

  return {
    uiScale: roundedScale,
    rootFontSize,
    aspectRatio: Math.round(aspectRatio * 100) / 100,
    aspectBucket
  };
}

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
      isWideDesktop: false,
      isUltraWideDesktop: false,
      orientation: 'landscape',
      isTouchDevice: false,
      uiScale: 1,
      rootFontSize: 16,
      aspectRatio: 1.6,
      aspectBucket: 'wide'
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const isCompactPhone = window.matchMedia(COMPACT_QUERY).matches;
  const isMobile = window.matchMedia(MOBILE_QUERY).matches;
  const isTablet = window.matchMedia(TABLET_QUERY).matches;
  const isDesktop = !isMobile && !isTablet;
  const isWideDesktop = width >= BREAKPOINTS.wideDesktop;
  const isUltraWideDesktop = width >= BREAKPOINTS.ultraWideDesktop;
  const deviceType = isMobile ? 'mobile' : isTablet ? 'tablet' : 'desktop';
  const orientation = width > height ? 'landscape' : 'portrait';
  const isTouchDevice = detectTouchDevice();
  const { uiScale, rootFontSize, aspectRatio, aspectBucket } = computeUiScale(
    width,
    height,
    deviceType
  );

  return {
    width,
    height,
    deviceType,
    isCompactPhone,
    isMobile,
    isTablet,
    isDesktop,
    isWideDesktop,
    isUltraWideDesktop,
    orientation,
    isTouchDevice,
    uiScale,
    rootFontSize,
    aspectRatio,
    aspectBucket
  };
}

function applyViewportToDocument(state) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-viewport', state.deviceType);
  root.setAttribute('data-touch', state.isTouchDevice ? 'true' : 'false');
  root.setAttribute('data-aspect', state.aspectBucket);
  root.style.setProperty('--ui-scale', String(state.uiScale));
  root.style.setProperty('--ui-root-size', `${state.rootFontSize}px`);
  root.style.fontSize = `${state.rootFontSize}px`;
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
        applyViewportToDocument(next);
        setViewport((prev) => {
          if (
            prev.width === next.width &&
            prev.height === next.height &&
            prev.deviceType === next.deviceType &&
            prev.orientation === next.orientation &&
            prev.isTouchDevice === next.isTouchDevice &&
            prev.uiScale === next.uiScale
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
