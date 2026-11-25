/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}', '../../packages/shared/src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset'), require('@itrike/shared/tailwind-preset')],
  plugins: [],
};
