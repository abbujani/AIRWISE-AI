/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: 'rgb(var(--canvas) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        elevated: 'rgb(var(--elevated) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        brand: {
          50: '#e8f7f0',
          100: '#c9eddd',
          200: '#95dcbd',
          300: '#5cc59a',
          400: '#2ea77c',
          500: '#168a66',
          600: '#0d6e53',
          700: '#0b5844',
          800: '#0a4537',
          900: '#08382e',
          950: '#062a23',
        },
        navy: {
          700: '#1b2a44',
          800: '#142138',
          900: '#0d1729',
          950: '#080f1d',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgb(13 23 41 / 0.04), 0 12px 32px -18px rgb(13 23 41 / 0.24)',
        lift: '0 18px 44px -24px rgb(13 23 41 / 0.35)',
      },
      borderRadius: {
        xl: '0.9rem',
        '2xl': '1.2rem',
      },
    },
  },
  plugins: [],
};
