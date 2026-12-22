/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#fff7ed', 100: '#ffedd5', 400: '#fb923c', 500: '#f97316', 600: '#ea580c', 700: '#c2410c' },
        ink: { 50: '#f3f7f7', 100: '#e3ecec', 200: '#cbdadb', 300: '#a9bdc0', 500: '#5b7a80', 700: '#24505a', 800: '#16383f', 900: '#0e2a30' },
        leaf: { 100: '#d9f2e6', 500: '#1fa971', 600: '#168a5b' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(18px)' }, '100%': { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        sheet: { '0%': { opacity: '0', transform: 'translateY(24px) scale(.98)' }, '100%': { opacity: '1', transform: 'none' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        sway: { '0%,100%': { transform: 'rotate(-3deg)' }, '50%': { transform: 'rotate(3deg)' } },
        scan: { '0%,100%': { top: '4%' }, '50%': { top: '92%' } },
        'ring-pulse': { '0%': { transform: 'scale(.9)', opacity: '.6' }, '100%': { transform: 'scale(1.7)', opacity: '0' } },
        'slide-in-right': { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        'slide-down': { from: { opacity: '0', transform: 'translateY(-8px)' }, to: { opacity: '1', transform: 'none' } },
        poke: { '0%,100%': { transform: 'translateX(-2px)' }, '50%': { transform: 'translateX(3px)' } },
      },
      animation: {
        'fade-up': 'fade-up .7s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .3s ease-out both',
        sheet: 'sheet .35s cubic-bezier(.2,.7,.2,1) both',
        float: 'float 6s ease-in-out infinite',
        sway: 'sway 5s ease-in-out infinite',
        scan: 'scan 3.2s ease-in-out infinite',
        'ring-pulse': 'ring-pulse 2s ease-out infinite',
        'slide-in-right': 'slide-in-right .35s cubic-bezier(.2,.7,.2,1) both',
        'slide-down': 'slide-down .25s ease-out both',
        poke: 'poke 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
