import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import UnicoLogo from './UnicoLogo';
import { BlurTextSwap, EASE_CRAFT, NumberPopIn } from './MotionPrimitives';
import { PRELOAD_PRODUCT_IMAGES } from '../data/constants';

const STAGE_MESSAGES = [
  'Đang khởi tạo không gian UniCo...',
  'Tải trước tài nguyên & hiệu ứng mượt...',
  'Đồng bộ chợ nội khu & KnosPay...'
];

function preloadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve();
    const img = new Image();
    const timer = setTimeout(resolve, 900);
    img.onload = () => {
      clearTimeout(timer);
      resolve();
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve();
    };
    img.src = src;
  });
}

export default function AppPreloader({ onReady }) {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(reduced ? 100 : 12);
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const minDisplayMs = reduced ? 220 : 1080;
    const startedAt = performance.now();

    const step1Timer = setTimeout(() => {
      if (!cancelled) {
        setStageIdx(1);
        setProgress((p) => Math.max(p, 52));
      }
    }, reduced ? 60 : 340);

    const step2Timer = setTimeout(() => {
      if (!cancelled) {
        setStageIdx(2);
        setProgress((p) => Math.max(p, 84));
      }
    }, reduced ? 120 : 720);

    const fontTask =
      typeof document !== 'undefined' && document.fonts?.ready
        ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))])
        : Promise.resolve();

    const imageTask = Promise.all(PRELOAD_PRODUCT_IMAGES.map(preloadImage));

    const chunkTask = Promise.allSettled([
      import('../pages/KnosPayPage'),
      import('../pages/OrdersPage'),
      import('../pages/OrderDetailPage')
    ]);

    let finishTimer = null;
    let hideTimer = null;

    Promise.all([fontTask, imageTask, chunkTask]).then(() => {
      if (cancelled) return;
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, minDisplayMs - elapsed);

      finishTimer = setTimeout(() => {
        if (cancelled) return;
        setProgress(100);
        hideTimer = setTimeout(() => {
          if (cancelled) return;
          setVisible(false);
          if (onReady) onReady();
        }, reduced ? 40 : 180);
      }, remaining);
    });

    return () => {
      cancelled = true;
      clearTimeout(step1Timer);
      clearTimeout(step2Timer);
      if (finishTimer) clearTimeout(finishTimer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [onReady, reduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Đang tải ứng dụng UniCo"
          initial={{ opacity: 1 }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0.16 } }
              : {
                  opacity: 0,
                  scale: 1.025,
                  filter: 'blur(8px)',
                  transition: { duration: 0.38, ease: EASE_CRAFT }
                }
          }
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-canvas px-6 select-none"
        >
          <div className="w-full max-w-sm space-y-6 text-center">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.42, ease: EASE_CRAFT }}
              className="flex flex-col items-center gap-3"
            >
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-surface shadow-[var(--shadow-float)]">
                <span className="organic-shimmer pointer-events-none absolute inset-0 rounded-2xl opacity-55" />
                <UnicoLogo variant="mark" className="relative h-9 text-ink" />
              </div>
              <div className="space-y-1">
                <div className="text-lg font-semibold tracking-[-0.02em] text-ink">
                  UniCo
                </div>
                <div className="shimmer-text text-xs font-medium min-h-[18px]">
                  <BlurTextSwap text={STAGE_MESSAGES[stageIdx]} swapKey={stageIdx} />
                </div>
              </div>
            </motion.div>

            <div className="space-y-2">
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-surfaceAlt">
                <motion.div
                  initial={{ width: '8%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: reduced ? 0.08 : 0.34, ease: EASE_CRAFT }}
                  className="relative h-full rounded-full bg-ink overflow-hidden"
                >
                  <span className="organic-shimmer absolute inset-0 opacity-45" />
                </motion.div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>Tải trước tài nguyên</span>
                <NumberPopIn value={progress} suffix="%" className="text-ink font-medium" />
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
