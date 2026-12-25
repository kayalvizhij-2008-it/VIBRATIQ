/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0E0912',
        forest: '#221126',
        emerald: { DEFAULT: '#C9764A', bright: '#E6A374' },
        electric: '#E6A374',
        champagne: '#CFA98A',
        gold: '#EBCFA6',
        amber: '#E8A04A',
        coral: '#E85C64',
        offwhite: '#F6EDE5',
        muted: '#A998A8',
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Bahnschrift"', '"DIN Alternate"', '"Segoe UI Semibold"', 'system-ui', 'sans-serif'],
        mono: ['"Cascadia Code"', '"JetBrains Mono"', '"SF Mono"', 'Consolas', 'monospace'],
      },
      boxShadow: {
        panel: '0 18px 50px -24px rgba(0,0,0,0.9), inset 0 1px 0 0 rgba(246,237,229,0.04)',
        glow: '0 0 30px -8px rgba(201,118,74,0.45)',
        goldglow: '0 0 30px -8px rgba(207,169,138,0.45)',
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseDot: {
          '0%,100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(201,118,74,0.5)' },
          '50%': { opacity: '.75', boxShadow: '0 0 0 6px rgba(201,118,74,0)' },
        },
        scan: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(220%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        dash: {
          to: { strokeDashoffset: '0' },
        },
        spinSlow: {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        floaty: 'floaty 5s ease-in-out infinite',
        pulseDot: 'pulseDot 2.2s ease-in-out infinite',
        scan: 'scan 2.8s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
        spinSlow: 'spinSlow 18s linear infinite',
      },
    },
  },
  plugins: [],
};
