import { configureITrike } from '@itrike/shared';

// Runs before anything renders (imported first in index.ts).
configureITrike({
  app: 'customer',
  allowedRole: 'PASSENGER',
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8001/api/v1',
  reverb: {
    key: process.env.EXPO_PUBLIC_REVERB_APP_KEY ?? '',
    host: process.env.EXPO_PUBLIC_REVERB_HOST ?? 'localhost',
    port: Number(process.env.EXPO_PUBLIC_REVERB_PORT ?? 8080),
    scheme: process.env.EXPO_PUBLIC_REVERB_SCHEME ?? 'http',
  },
});
