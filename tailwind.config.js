/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        display: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        surfaceAlt: 'var(--bg-surface-alt)',
        ink: 'var(--text-primary)',
        secondary: 'var(--text-secondary)',
        muted: 'var(--text-muted)',
        accent: 'var(--accent-primary)',
        accentHover: 'var(--accent-hover)',
        accentSoft: 'var(--accent-soft)',
        borderSubtle: 'var(--border-subtle)',
        borderStrong: 'var(--border-strong)',
        positive: 'var(--positive)',
        positiveSoft: 'var(--positive-soft)',
        warning: 'var(--warning)',
        warningSoft: 'var(--warning-soft)',
        danger: 'var(--danger)',
        dangerSoft: 'var(--danger-soft)',
        brandAmber: 'var(--brand-amber)',
        brandGreen: 'var(--brand-green)',
        brandCoral: 'var(--brand-coral)',
        overlayBg: 'var(--overlay-bg)',
        overlayInk: 'var(--overlay-ink)'
      },
      transitionTimingFunction: {
        unslop: 'cubic-bezier(0.22, 1, 0.36, 1)'
      }
    }
  },
  plugins: []
};
