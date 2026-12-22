const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        subtle: token('subtle'),
        line: token('line'),
        control: token('control'),
        ink: token('ink'),
        muted: token('muted'),
        primary: { DEFAULT: token('primary'), ink: token('primary-ink'), soft: token('primary-soft') },
        cta: { DEFAULT: token('cta'), hover: token('cta-hover'), ink: token('cta-ink') },
        success: { DEFAULT: token('success'), soft: token('success-soft') },
        warning: { DEFAULT: token('warning'), soft: token('warning-soft') },
        danger: { DEFAULT: token('danger'), soft: token('danger-soft') },
      },
      fontFamily: { sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '1rem', control: '0.75rem' },
      boxShadow: { card: '0 1px 2px rgb(2 6 23 / 0.05), 0 4px 16px -8px rgb(2 6 23 / 0.08)' },
    },
  },
}
