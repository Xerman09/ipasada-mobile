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
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable'; message: string }
  | { status: 'ready'; fix: DeviceFix };

/**
 * Watches the passenger's position while the screen is open. The booking origin check
 * (Task 5.3) uses this fix: the backend refuses mock locations and accuracy worse than 50 m.
 */
export function useDeviceLocation(): { state: LocationState; retry: () => void } {
  const [state, setState] = useState<LocationState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (!permission.granted) {
        setState({ status: 'denied', canAskAgain: permission.canAskAgain && Platform.OS !== 'web' });
        return;
      }
      try {
        sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 5000 }, (loc) => {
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
        });
      } catch {
        if (!cancelled) setState({ status: 'unavailable', message: 'Could not get your location. Turn on location services, then try again.' });
      }
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((a) => a + 1);
  }, []);

  return { state, retry };
}
