/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // The app already sets Geist on :root; naming it here makes
        // `font-sans` mean the same thing instead of Tailwind's default stack.
        sans: ['"Geist Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // The brand mark's own face — used for display numbers and headings
        // so the workspace reads as jewellery rather than as a spreadsheet.
        display: ['"Geist Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['ui-serif', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
      colors: {
        // A ramp around the workspace's own --theme-primary (#3C2E60), so a
        // component can reach for brand-100/brand-700 instead of inventing a
        // one-off violet each time. 700 IS the theme colour.
        brand: {
          50: '#f6f4fb',
          100: '#edeaf9',
          200: '#dbcee2',
          300: '#bda9d0',
          400: '#9479b0',
          500: '#6f558e',
          600: '#523c72',
          700: '#3c2e60',
          800: '#2c2148',
          900: '#1d1631',
        },
        // The brand mark's gold, as a usable ramp.
        gold: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#facc15',
          500: '#eab308',
          600: '#b45309',
        },
      },
      borderRadius: {
        card: '1.625rem',
        panel: '1.875rem',
      },
      boxShadow: {
        // Three steps of elevation instead of a different hand-written
        // rgba shadow on every card.
        soft: '0 10px 30px -14px rgba(15,23,42,0.18)',
        card: '0 20px 55px -24px rgba(29,22,49,0.28)',
        lifted: '0 32px 80px -28px rgba(29,22,49,0.42)',
        inner_hairline: 'inset 0 1px 0 0 rgba(255,255,255,0.75)',
      },
      keyframes: {
        'sj-rise': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'none' },
        },
        'sj-fade': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'sj-pop': {
          '0%': { transform: 'scale(0.94)', opacity: '0' },
          '60%': { transform: 'scale(1.02)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'sj-shimmer': {
          from: { backgroundPosition: '200% 0' },
          to: { backgroundPosition: '-200% 0' },
        },
      },
      animation: {
        'sj-rise': 'sj-rise 620ms cubic-bezier(0.16,1,0.3,1) both',
        'sj-fade': 'sj-fade 500ms ease-out both',
        'sj-pop': 'sj-pop 420ms cubic-bezier(0.16,1,0.3,1) both',
        'sj-shimmer': 'sj-shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
}
