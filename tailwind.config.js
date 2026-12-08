/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#FEF08A',
          greenDark: '#FDE047',
          yellow: '#FEF08A',
          violet: '#a66bff',
          red: '#ef4444',
          redDark: '#dc2626',
        },
        fintech: {
          bg: '#171717',
          surface: '#1f1f1f',
          elevated: '#242424',
          card: '#1f1f1f',
          cardHover: '#242424',
          border: 'rgba(255, 255, 255, 0.1)',
          accent: '#FEF08A',
          accentGlow: '#FDE047',
          crimson: '#ef4444',
          crimsonGlow: '#dc2626',
          cyan: '#a66bff',
          purple: '#a66bff',
          violet: '#a66bff',
          muted: '#A3A3A3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
