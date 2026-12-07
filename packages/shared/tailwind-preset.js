/**
 * iTrike shared brand tokens for NativeWind (keep in sync with itrike-backend/resources/css/app.css).
 * Each app: presets: [require('nativewind/preset'), require('@itrike/shared/tailwind-preset')]
 */
const { roles } = require('./src/theme/roles');

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const cssVars = (set) => Object.fromEntries(Object.entries(set).map(([name, hex]) => [`--${name}`, channels(hex)]));

module.exports = {
  roles,
  theme: {
    extend: {
      // iPasada typeface (loaded by useBrandFonts). One family per weight.
      fontFamily: {
        jakarta: ['PlusJakartaSans_400Regular'],
        'jakarta-medium': ['PlusJakartaSans_500Medium'],
        'jakarta-semibold': ['PlusJakartaSans_600SemiBold'],
        'jakarta-bold': ['PlusJakartaSans_700Bold'],
        'jakarta-extrabold': ['PlusJakartaSans_800ExtraBold'],
        // Passenger headings and fares (loaded by the passenger app only).
        outfit: ['Outfit_600SemiBold'],
        'outfit-bold': ['Outfit_700Bold'],
        mono: ['SpaceMono_700Bold'],
      },
      colors: {
        // Role colors (bg-surface, text-ink, border-line, ...) follow the app's theme: they read CSS
        // variables that the base rule below sets for light and for dark. Opacity works (bg-ink/10).
        ...Object.fromEntries(Object.keys(roles.light).map((name) => [name, `rgb(var(--${name}) / <alpha-value>)`])),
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
  plugins: [
    // NativeWind reads ':root' as the light values and '.dark:root' as the dark ones (darkMode: 'class').
    ({ addBase }) => addBase({ ':root': cssVars(roles.light), '.dark:root': cssVars(roles.dark) }),
  ],
};
