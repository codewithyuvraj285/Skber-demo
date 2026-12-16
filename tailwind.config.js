/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f2f5fb',
          100: '#e3e9f5',
          200: '#c6d2e8',
          300: '#9db1d4',
          400: '#6d89ba',
          500: '#4c6aa1',
          600: '#3a5487',
          700: '#31446d',
          800: '#1e2d49',
          900: '#141f34',
          950: '#0b1424',
        },
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        ink: {
          50: '#f7f8fa',
          100: '#eef0f4',
          200: '#e2e5eb',
          300: '#c9ced8',
          400: '#9ca4b3',
          500: '#6f7889',
          600: '#535c6d',
          700: '#3f4757',
          800: '#2b3240',
          900: '#1b2130',
          950: '#0f1420',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 22, 36, 0.04), 0 8px 24px rgba(15, 22, 36, 0.06)',
        lift: '0 4px 12px rgba(15, 22, 36, 0.06), 0 24px 48px -16px rgba(15, 22, 36, 0.18)',
        glow: '0 8px 28px -8px rgba(37, 99, 235, 0.55)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'rise-in': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '80%, 100%': { transform: 'scale(1.9)', opacity: '0' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.25s ease-out both',
        'rise-in': 'rise-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-right': 'slide-in-right 0.28s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.2, 0.6, 0.4, 1) infinite',
      },
    },
  },
  plugins: [],
}
