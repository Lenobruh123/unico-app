/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      screens: {
        '3xl': '1800px',
        '4xl': '2400px'
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Inter"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        canvas: 'rgb(var(--bg-canvas-rgb) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
        surfaceAlt: 'rgb(var(--bg-surface-alt-rgb) / <alpha-value>)',
        ink: 'rgb(var(--text-primary-rgb) / <alpha-value>)',
        secondary: 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
        muted: 'rgb(var(--text-muted-rgb) / <alpha-value>)',
        accent: 'rgb(var(--accent-primary-rgb) / <alpha-value>)',
        accentHover: 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
        accentSoft: 'rgb(var(--accent-soft-rgb) / <alpha-value>)',
        borderSubtle: 'var(--border-subtle)',
        borderStrong: 'var(--border-strong)',
        positive: 'rgb(var(--positive-rgb) / <alpha-value>)',
        positiveSoft: 'rgb(var(--positive-soft-rgb) / <alpha-value>)',
        warning: 'rgb(var(--warning-rgb) / <alpha-value>)',
        warningSoft: 'rgb(var(--warning-soft-rgb) / <alpha-value>)',
        danger: 'rgb(var(--danger-rgb) / <alpha-value>)',
        dangerSoft: 'rgb(var(--danger-soft-rgb) / <alpha-value>)',
        brandAmber: 'rgb(var(--brand-amber-rgb) / <alpha-value>)',
        brandGreen: 'rgb(var(--brand-green-rgb) / <alpha-value>)',
        brandCoral: 'rgb(var(--brand-coral-rgb) / <alpha-value>)',
        overlayBg: 'var(--overlay-bg)',
        overlayInk: 'rgb(var(--overlay-ink-rgb) / <alpha-value>)'
      },
      transitionTimingFunction: {
        unslop: 'cubic-bezier(0.22, 1, 0.36, 1)'
      }
    }
  },
  plugins: []
};
