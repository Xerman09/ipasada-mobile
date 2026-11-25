/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // iTrike shared brand tokens (keep in sync with itrike-backend/tailwind.config.js)
      colors: {
        brand: {
          navy: '#0F1E36',
          slate: '#1E3250',
          amber: '#F59E0B',
          emerald: '#10B981',
          sky: '#0284C7',
          crimson: '#DC2626',
          canvas: '#F8FAFC',
          card: '#FFFFFF',
        },
      },
    },
  },
  plugins: [],
};
