/**
 * iTrike shared brand tokens for NativeWind (keep in sync with itrike-backend/resources/css/app.css).
 * Each app: presets: [require('nativewind/preset'), require('@itrike/shared/tailwind-preset')]
 */
module.exports = {
  theme: {
    extend: {
      // iPasada typeface (loaded by useBrandFonts). One family per weight.
      fontFamily: {
        jakarta: ['PlusJakartaSans_400Regular'],
        'jakarta-medium': ['PlusJakartaSans_500Medium'],
        'jakarta-semibold': ['PlusJakartaSans_600SemiBold'],
        'jakarta-bold': ['PlusJakartaSans_700Bold'],
        'jakarta-extrabold': ['PlusJakartaSans_800ExtraBold'],
      },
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
};
