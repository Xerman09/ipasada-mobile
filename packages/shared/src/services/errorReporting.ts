import type * as SentryModule from '@sentry/react-native';

import { getConfig } from '../config';
import { useAuthStore } from '../stores/authStore';
import { scrubBreadcrumb, scrubEvent } from './errorScrub';

let started = false;

/**
 * Sends crashes and unhandled errors to Sentry (Phase 32.1), when the build has a DSN
 * (EXPO_PUBLIC_SENTRY_DSN). Each report carries the app, its version, the variant and the
 * driver's town; never a name, phone number or location (see errorScrub.ts).
 * Off in development, so a local mistake never lands in the reporter.
 *
 * Phase 40.5: Sentry is about a quarter of the app's code, and Metro here runs every imported
 * module at start-up. It is loaded only once a DSN says it is needed, so a build without one
 * starts faster and uses less memory on a cheap phone.
 */
export function initErrorReporting(dsn: string | undefined) {
  if (started || !dsn || __DEV__) return;
  started = true;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Sentry: typeof SentryModule = require('@sentry/react-native');

  const { app, variant = 'production' } = getConfig();
  Sentry.init({
    dsn,
    environment: variant,
    sendDefaultPii: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    reportAccessibilityIdentifier: false,
    enableCaptureFailedRequests: false,
    tracesSampleRate: 0,
    initialScope: { tags: { app } },
    beforeSend: (event) => scrubEvent(event),
    beforeBreadcrumb: (crumb) => (crumb.category === 'console' ? null : scrubBreadcrumb(crumb)),
  });

  // The town follows whoever is signed in: a driver's TODA town, "unknown" otherwise.
  const tagTown = (town: string | null | undefined) => Sentry.setTag('town', town || 'unknown');
  tagTown(useAuthStore.getState().user?.town);
  useAuthStore.subscribe((state, prev) => {
    if (state.user?.town !== prev.user?.town) tagTown(state.user?.town);
  });
}
