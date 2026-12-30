/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand tones follow the active workspace: logo orange for Pet Owner,
        // logo leaf-green for Farmer. Values come from the CSS variables in src/index.css.
        brand: {
          50: 'rgb(var(--brand-50) / <alpha-value>)',
          100: 'rgb(var(--brand-100) / <alpha-value>)',
          200: 'rgb(var(--brand-200) / <alpha-value>)',
          300: 'rgb(var(--brand-300) / <alpha-value>)',
          400: 'rgb(var(--brand-400) / <alpha-value>)',
          500: 'rgb(var(--brand-500) / <alpha-value>)',
          600: 'rgb(var(--brand-600) / <alpha-value>)',
          700: 'rgb(var(--brand-700) / <alpha-value>)',
          800: 'rgb(var(--brand-800) / <alpha-value>)',
          900: 'rgb(var(--brand-900) / <alpha-value>)',
        },
        ink: { 50: '#f3f7f7', 100: '#e3ecec', 200: '#cbdadb', 300: '#a9bdc0', 400: '#83999d', 500: '#5b7a80', 600: '#3d626a', 700: '#24505a', 800: '#16383f', 900: '#0e2a30' },
        // Leaf palette is sampled from the Vetzora logo mark so status greens match Farmer theme.
        leaf: {
          50: '#f0fcf7',
          100: '#dcf7ec',
          200: '#b7eed8',
          300: '#86e3bf',
          400: '#5ad9a6',
          500: '#37ce8e',
          600: '#1b9565',
          700: '#14754f',
          800: '#106044',
          900: '#0c4d36',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(18px)' }, '100%': { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'welcome-in': {
          '0%': { opacity: '0', transform: 'translateY(22px) scale(.97)' },
          '60%': { opacity: '1', transform: 'translateY(0) scale(1.015)' },
          '100%': { opacity: '1', transform: 'none' },
        },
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
        'welcome-in': 'welcome-in .8s cubic-bezier(.2,.7,.2,1) both',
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
