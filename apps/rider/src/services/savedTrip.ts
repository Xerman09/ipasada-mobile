import { type DriverTrip, queryClient, useAuthStore } from '@itrike/shared';

import { storage } from './storage';

/**
 * The driver's current trip, kept on the phone so it is still there when the app is opened again
 * without signal. Steps tapped meanwhile are saved apart (offlineQueue). It holds passengers'
 * names and stops, so it goes as soon as the trip ends or the driver signs out.
 */
interface Saved {
  userId: string;
  /** When the server last confirmed the trip. */
  at: number;
  trip: DriverTrip;
}

const KEY = 'itrike.rider.current-trip.v1';
const TRIP = ['current-trip'];
/** Older than this, the trip has surely ended some other way: don't show it or share the GPS for it. */
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

async function read(userId: string): Promise<Saved | null> {
  try {
    const saved = JSON.parse((await storage.get(KEY)) ?? 'null') as Saved | null;
    return saved?.trip && saved.userId === userId && Date.now() - saved.at < MAX_AGE_MS ? saved : null;
  } catch {
    return null;
  }
}

/** Brings the saved trip back, then keeps the copy up to date. Returns a stop function. */
export function keepTrip(userId: string): () => void {
  let stopped = false;
  let lastAt = 0;

  const save = () => {
    const query = queryClient.getQueryState<DriverTrip | null>(TRIP);
    if (stopped || query?.data === undefined || query.dataUpdatedAt === lastAt) return;
    lastAt = query.dataUpdatedAt;
    const write = query.data ? storage.set(KEY, JSON.stringify({ userId, at: lastAt, trip: query.data } satisfies Saved)) : storage.remove(KEY);
    write.catch(() => undefined); // storage full: the trip still shows while the app runs
  };

  let unsubscribe: () => void = () => undefined;
  void read(userId).then((saved) => {
    if (stopped) return;
    // The server may have answered first: its word is newer.
    if (saved && queryClient.getQueryData(TRIP) === undefined) {
      lastAt = saved.at;
      queryClient.setQueryData(TRIP, saved.trip, { updatedAt: saved.at });
    }
    save();
    unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.query.queryKey[0] === TRIP[0]) save();
    });
  });

  return () => {
    stopped = true;
    unsubscribe();
    if (useAuthStore.getState().user?.id !== userId) storage.remove(KEY).catch(() => undefined);
  };
}
