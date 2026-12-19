import { configureITrike, devServerHost, initErrorReporting } from '@itrike/shared';

// In dev, empty .env values fall back to the PC running Expo, so a new Wi-Fi IP needs no config
// change. Release builds never guess a plain-HTTP server: they use only the URLs the build sets
// (VULN-005), and Reverb defaults to https.
const host = devServerHost() ?? 'localhost';

// Runs before anything renders (imported first in index.ts).
configureITrike({
  app: 'customer',
  allowedRole: 'PASSENGER',
  variant: process.env.EXPO_PUBLIC_APP_VARIANT === 'staging' ? 'staging' : 'production',
  distribution: process.env.EXPO_PUBLIC_DISTRIBUTION === 'store' ? 'store' : 'apk',
  apiUrl: process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? `http://${host}:8001/api/v1` : ''),
  reverb: {
    key: process.env.EXPO_PUBLIC_REVERB_APP_KEY ?? '',
    host: process.env.EXPO_PUBLIC_REVERB_HOST || host,
    port: Number(process.env.EXPO_PUBLIC_REVERB_PORT || 8080),
    scheme: process.env.EXPO_PUBLIC_REVERB_SCHEME || (__DEV__ ? 'http' : 'https'),
  },
});

// Crash and error reports, when the build has a DSN (Phase 32.1).
initErrorReporting(process.env.EXPO_PUBLIC_SENTRY_DSN);
