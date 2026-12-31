import { useEffect, useState } from 'react';

export default function ScrollToTopButton({ threshold = 300 }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        setVisible(window.scrollY > threshold);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [threshold]);

  function handleScrollTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <button
      type="button"
      onClick={handleScrollTop}
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      className={`group fixed right-4 bottom-20 lg:right-6 lg:bottom-6 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-surface/90 backdrop-blur-md text-ink shadow-[var(--shadow-float)] ring-1 ring-black/10 dark:ring-white/[0.12] transition-all duration-200 ease-out hover:bg-surfaceAlt hover:ring-black/15 dark:hover:ring-white/20 hover:scale-105 active:scale-95 ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-0.5"
      >
        <path d="M12.92 5.42a1.3 1.3 0 0 0-1.84 0L4.38 15.86c-.62.96.28 2.15 1.35 1.79l5.55-1.88a2.25 2.25 0 0 1 1.44 0l5.55 1.88c1.07.36 1.97-.83 1.35-1.79L12.92 5.42Z" />
      </svg>
    </button>
  );
}
