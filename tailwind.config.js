/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/web/public/**/*.{html,js}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#07090d',
          900: '#0b0d13',
          850: '#0f1218',
          800: '#131722',
          700: '#1b2130',
          600: '#252c3d',
        },
        mist: {
          100: '#eef1f8',
          300: '#b9c1d0',
          500: '#7f8899',
          700: '#4d5566',
        },
        accent: {
          DEFAULT: '#8b93ff',
          soft: '#b3b9ff',
          deep: '#5961e8',
        },
        mint: '#7ee7c7',
        sand: '#f2c879',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Sora', '"Plus Jakarta Sans"', 'ui-sans-serif', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 28px 70px -40px rgba(0, 0, 0, 0.95)',
        glow: '0 18px 45px -18px rgba(139, 147, 255, 0.75)',
        'glow-mint': '0 18px 45px -18px rgba(126, 231, 199, 0.5)',
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(.97)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        'spin-slow': {
          to: { transform: 'rotate(360deg)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '.45' },
        },
        eq: {
          '0%, 100%': { transform: 'scaleY(.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
      },
      animation: {
        rise: 'rise .55s cubic-bezier(.22, 1, .36, 1) both',
        'toast-in': 'toast-in .25s ease-out both',
        'spin-slow': 'spin-slow 14s linear infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        eq: 'eq .9s ease-in-out infinite',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(.22, 1, .36, 1)',
      },
    },
  },
  plugins: [],
};
