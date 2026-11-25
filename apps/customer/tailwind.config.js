/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}', '../../packages/shared/src/**/*.{js,jsx,ts,tsx}'],
  // 'class' lets NativeWind run in the web preview (the default 'media' mode throws there).
  darkMode: 'class',
  presets: [require('nativewind/preset'), require('@itrike/shared/tailwind-preset')],
  plugins: [],
};
