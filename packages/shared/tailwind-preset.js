/**
 * iTrike shared brand tokens for NativeWind (keep in sync with itrike-backend/resources/css/app.css).
 * Each app: presets: [require('nativewind/preset'), require('@itrike/shared/tailwind-preset')]
 */

// Role colors for light and dark mode, the same names and values as the web portal's
// (--canvas, --surface, --ink, ...). Light values are used as plain colors for now; the dark set is
// wired in when the apps get a theme switch (dark-mode phase 4).
const roles = {
  light: {
    canvas: '#F8FAFC', surface: '#FFFFFF', 'surface-2': '#F8FAFC', 'surface-3': '#F1F5F9',
    line: '#E2E8F0', 'line-soft': '#F1F5F9', 'line-strong': '#CBD5E1',
    ink: '#0F1E36', 'ink-2': '#334155', 'ink-3': '#475569', muted: '#64748B', faint: '#94A3B8',
  },
  dark: {
    canvas: '#0A1322', surface: '#101B2D', 'surface-2': '#142136', 'surface-3': '#1B2A42',
    line: '#23344E', 'line-soft': '#1B2A42', 'line-strong': '#314664',
    ink: '#EEF2F8', 'ink-2': '#CBD5E1', 'ink-3': '#B6C2D3', muted: '#94A3B8', faint: '#6E809A',
  },
};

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
      },
      colors: {
        ...roles.light,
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
