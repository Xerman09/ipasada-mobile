import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

export interface DeviceFix {
  latitude: number;
  longitude: number;
  /** Radius in meters within which the true position probably lies. */
  accuracy: number;
  /** True when the OS says the position comes from a mock provider or spoofing tool. */
  mocked: boolean;
}

export type LocationState =
  | { status: 'loading' }
  /**
   * blocked: the browser blocks location for this site (web only); it will not ask again.
   * approximate: the phone shared only an approximate area, which cannot place a pickup.
   */
  | { status: 'denied'; canAskAgain: boolean; blocked?: boolean; approximate?: boolean }
  | { status: 'unavailable'; message: string }
  | { status: 'ready'; fix: DeviceFix; test?: boolean };

/**
 * Development only: a pickup in Poblacion, inside Sample Poblacion TODA's area, about 400 m
 * from the market terminal. Lets the passenger app be tried in a desktop browser, which
 * usually has no GPS and is often less precise than the 50 m a booking needs.
 */
export const DEV_TEST_LOCATION = { latitude: 14.0731, longitude: 121.3253 };

/** Why the browser gave no position: 1 blocked, 2 unavailable, 3 timeout (GeolocationPositionError codes). */
function probeBrowser(): Promise<0 | 1 | 2 | 3> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve(2);
    navigator.geolocation.getCurrentPosition(
      () => resolve(0),
      (e) => resolve(e.code === 1 || e.code === 3 ? e.code : 2),
      { timeout: 15000, maximumAge: 60000 },
    );
  });
}

/**
 * Watches the passenger's position while the screen is open. The booking origin check
 * (Task 5.3) uses this fix: the backend refuses mock locations and accuracy worse than 50 m.
 */
export function useDeviceLocation(): { state: LocationState; retry: () => void; startTestLocation?: () => void } {
  const [state, setState] = useState<LocationState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [testMode, setTestMode] = useState(false);

  useEffect(() => {
    if (testMode) {
      setState({ status: 'ready', fix: { ...DEV_TEST_LOCATION, accuracy: 10, mocked: false }, test: true });
      return;
    }
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      // On the web, expo-location reports every failure as "denied". Ask the browser directly
      // so a blocked site, location turned off on the computer and a timeout each get their own help.
      if (Platform.OS === 'web') {
        const code = await probeBrowser();
        if (cancelled) return;
        if (code === 1 && typeof window !== 'undefined' && !window.isSecureContext) {
          // Browsers refuse location on plain-http pages other than localhost (e.g. a LAN IP) and
          // report it as "denied", so the site setting cannot help: the address must change.
          const local = `http://localhost${window.location.port ? `:${window.location.port}` : ''}`;
          return setState({
            status: 'unavailable',
            message:
              `Browsers only share location on secure (HTTPS) pages, and ${window.location.host} is not one. ` +
              `On this computer, open ${local} instead. On an Android phone, open chrome://flags, enable ` +
              `"Insecure origins treated as secure", add ${window.location.origin}, then relaunch Chrome.`,
          });
        }
        if (code === 1) return setState({ status: 'denied', canAskAgain: false, blocked: true });
        if (code === 2) {
          return setState({
            status: 'unavailable',
            message:
              'This computer could not find its location. Turn on location services (on Windows: Settings › Privacy & security › Location), then try again.',
          });
        }
        if (code === 3) return setState({ status: 'unavailable', message: 'Finding your location took too long. Check your connection, then try again.' });
      } else {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (!permission.granted) return setState({ status: 'denied', canAskAgain: permission.canAskAgain });

        // Android 12+ and iOS 14+ always let the person pick "Approximate" in the system dialog
        // (an app cannot hide that choice; Precise is preselected). An approximate area is off by
        // up to ~3 km, so a pickup is impossible: ask again for precise instead of carrying on.
        // Android shows an "upgrade to precise" dialog on a second request; iOS only in Settings.
        if (permission.android?.accuracy === 'coarse' || permission.ios?.accuracy === 'reduced') {
          return setState({ status: 'denied', canAskAgain: Platform.OS === 'android' && permission.canAskAgain, approximate: true });
        }
      }

      try {
        sub = await Location.watchPositionAsync(
          // Highest = GPS-grade fix; on Android, also asks to turn on Google Location Accuracy if it is off.
          { accuracy: Location.Accuracy.Highest, distanceInterval: 5, timeInterval: 5000, mayShowUserSettingsDialog: true },
          (loc) => {
            if (cancelled) return;
            setState({
              status: 'ready',
              fix: {
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                accuracy: loc.coords.accuracy ?? 9999,
                mocked: loc.mocked === true,
              },
            });
          },
        );
      } catch {
        if (!cancelled) setState({ status: 'unavailable', message: 'Could not get your location. Turn on location services, then try again.' });
      }
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [attempt, testMode]);

  const retry = useCallback(() => {
    setTestMode(false);
    setState({ status: 'loading' });
    setAttempt((a) => a + 1);
  }, []);

  const startTestLocation = useCallback(() => setTestMode(true), []);

  // Never in a release build: a real booking must come from the phone's own GPS.
  return { state, retry, startTestLocation: __DEV__ ? startTestLocation : undefined };
}
