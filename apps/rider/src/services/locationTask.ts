import { driverApi, tokenStorage } from '@itrike/shared';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Task 9.6: the driver's position goes to POST /driver/location every few seconds during
 * a trip, so the passenger's map moves and the trip is recorded for safety (Task 7.1).
 *
 * In a real build (the APK) this is a background task with an Android foreground-service
 * notification, so it keeps going with the app minimised or the screen off. Expo Go and
 * the web cannot run background location, so there it tracks only while the app is open.
 */
export const TRIP_LOCATION_TASK = 'itrike-trip-location';

/** background: keeps going when minimised. foreground: only while the app is open. off: no permission. */
export type TrackingMode = 'background' | 'foreground' | 'off';

export interface TrackingStatus {
  mode: TrackingMode | null;
  lastSentAt: number | null;
  /** Why the last fix was refused (mock GPS, impossible speed), or null. */
  problem: string | null;
}

const MIN_GAP_MS = 4000; // the API allows 120 fixes a minute; one every ~5 s is plenty

let status: TrackingStatus = { mode: null, lastSentAt: null, problem: null };
const listeners = new Set<() => void>();
let lastAttempt = 0;
let watcher: Location.LocationSubscription | null = null;

function setStatus(next: Partial<TrackingStatus>) {
  status = { ...status, ...next };
  listeners.forEach((l) => l());
}

async function sendFix(loc: Location.LocationObject) {
  if (Date.now() - lastAttempt < MIN_GAP_MS) return;
  lastAttempt = Date.now();
  // A task the OS restarted after sign-out has nobody to report for: stop it.
  if (!(await tokenStorage.get())) {
    await stopTripTracking();
    return;
  }
  const { latitude, longitude, speed, heading } = loc.coords;
  try {
    await driverApi.sendLocation({
      latitude,
      longitude,
      speed_kmh: speed !== null && speed >= 0 ? Math.round(speed * 3.6 * 10) / 10 : null,
      heading: heading !== null && heading >= 0 && heading <= 360 ? heading : null,
      is_mock_gps: loc.mocked === true,
    });
    setStatus({ lastSentAt: Date.now(), problem: null });
  } catch (e) {
    const res = (e as { response?: { status: number; data?: { message?: string } } }).response;
    // 422 is the server refusing the fix (mock GPS, a jump); no answer is just a dead zone.
    if (res?.status === 422) setStatus({ problem: res.data?.message ?? 'Your location was refused.' });
  }
}

const canRunInBackground = Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

// Must be defined when the JS bundle loads (imported from the root layout), so a task the OS
// wakes up with the app in the background finds its handler.
if (canRunInBackground) {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TRIP_LOCATION_TASK, async ({ data, error }) => {
    if (error || !data?.locations?.length) return;
    await sendFix(data.locations[data.locations.length - 1]);
  });
}

/** Starts tracking for the current trip. Asks for "all the time" location where it can. */
export async function startTripTracking(): Promise<TrackingMode> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    setStatus({ mode: 'off' });
    return 'off';
  }

  if (canRunInBackground && (await TaskManager.isAvailableAsync())) {
    try {
      const bg = await Location.requestBackgroundPermissionsAsync();
      if (bg.status === 'granted') {
        if (!(await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK))) {
          await Location.startLocationUpdatesAsync(TRIP_LOCATION_TASK, {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: 10,
            activityType: Location.ActivityType.AutomotiveNavigation,
            pausesUpdatesAutomatically: false,
            showsBackgroundLocationIndicator: true,
            foregroundService: {
              notificationTitle: 'iPasada Rider: trip in progress',
              notificationBody: 'Sharing your location with your passenger until the trip ends.',
              notificationColor: '#F59E0B',
              killServiceOnDestroy: false,
            },
          });
        }
        watcher?.remove();
        watcher = null;
        setStatus({ mode: 'background' });
        return 'background';
      }
    } catch {
      // Fall back to tracking while the app is open.
    }
  }

  if (!watcher) {
    watcher = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 }, (loc) => void sendFix(loc));
  }
  setStatus({ mode: 'foreground' });
  return 'foreground';
}

export async function stopTripTracking() {
  watcher?.remove();
  watcher = null;
  if (canRunInBackground) {
    try {
      if (await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK)) await Location.stopLocationUpdatesAsync(TRIP_LOCATION_TASK);
    } catch {
      // Not running.
    }
  }
  setStatus({ mode: null, problem: null });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => status;

export function useTrackingStatus(): TrackingStatus {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
