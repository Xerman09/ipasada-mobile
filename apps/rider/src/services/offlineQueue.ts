import { authErrorMessage, driverApi, type DriverTrip, type DriverTripBooking, type PhotoSource, queryClient } from '@itrike/shared';
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { useSyncExternalStore } from 'react';

import { dropPhoto, keepPhoto, photoExists } from './offlinePhotos';
import { storage } from './storage';

/**
 * Task 9.6: trip steps (arrive, boarding PIN, drop-off, finish) survive cellular dead zones.
 *
 * Every step goes through submit(): it is saved to the phone first, then sent. Without a
 * connection it stays saved and is sent, in order, as soon as the phone is back online
 * (network change, app back in front, or a retry every 15 seconds). Telemetry pings are
 * not buffered; only the trip lifecycle, which must never be lost.
 *
 * Phase 40.1: each step carries the time it was tapped (happened_at), so a step sent late is
 * recorded at the real time. Errand proof photos are saved too: the photo is copied into the
 * app's folder (offlinePhotos) and deleted once the server has it.
 */
export type TripStep =
  | { kind: 'arrive'; tripId: string; bookingId: string }
  | { kind: 'pickup'; tripId: string; bookingId: string; pin: string }
  | { kind: 'errand-pickup'; tripId: string; bookingId: string; photo: PhotoSource; itemCost?: number }
  | { kind: 'dropoff'; tripId: string; bookingId: string; photo?: PhotoSource; deliveryCode?: string; fare?: number }
  | { kind: 'complete'; tripId: string };

export type QueuedStep = TripStep & { id: string; queuedAt: number };

/** sent: the server took it. queued: saved, will be sent later. rejected: the server said no. */
export type SubmitResult = { status: 'sent'; data: unknown } | { status: 'queued' } | { status: 'rejected'; error: unknown; message: string };

export interface StepFailure {
  step: QueuedStep;
  message: string;
  /** The step's saved photo was lost: the trip screen asks for a new one. */
  photoLost?: boolean;
}

interface State {
  steps: QueuedStep[];
  failures: StepFailure[];
  loaded: boolean;
}

const KEY = 'itrike.rider.trip-steps.v1';
const RETRY_MS = 15_000;

let state: State = { steps: [], failures: [], loaded: false };
const listeners = new Set<() => void>();
const waiters = new Map<string, (r: SubmitResult) => void>();
let flushing: Promise<void> | null = null;

function setState(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

async function persist() {
  try {
    await storage.set(KEY, JSON.stringify({ steps: state.steps, failures: state.failures }));
  } catch {
    // Storage full or unavailable: the step is still in memory and will be sent while the app runs.
  }
}

async function load() {
  if (state.loaded) return;
  try {
    const saved = JSON.parse((await storage.get(KEY)) ?? 'null') as Pick<State, 'steps' | 'failures'> | null;
    // Steps submitted before loading finished stay after the saved ones, so the order holds.
    setState({ steps: [...(saved?.steps ?? []), ...state.steps], failures: [...(saved?.failures ?? []), ...state.failures], loaded: true });
  } catch {
    setState({ loaded: true });
  }
}

/** A saved photo the phone has since lost: the step can never be sent as it is. */
class PhotoLost extends Error {}

const photoOf = (step: TripStep): PhotoSource | undefined => ('photo' in step ? step.photo : undefined);

function send(step: QueuedStep): Promise<unknown> {
  const photo = photoOf(step);
  if (photo && !photoExists(photo)) return Promise.reject(new PhotoLost());
  // The arrival time is the server's own: the passenger's wait starts when they can be told.
  const at = new Date(step.queuedAt).toISOString();
  switch (step.kind) {
    case 'arrive':
      return driverApi.arrive(step.tripId, step.bookingId);
    case 'pickup':
      return driverApi.pickup(step.bookingId, step.pin, at);
    case 'errand-pickup':
      return driverApi.errandPickup(step.bookingId, step.photo, step.itemCost, at);
    case 'dropoff':
      return driverApi.dropoff(step.bookingId, step.photo, at, step.deliveryCode, step.fare);
    case 'complete':
      return driverApi.completeTrip(step.tripId, at);
  }
}

/**
 * What a failed send means. retry: no answer (dead zone, timeout, server down), keep it.
 * done: 409, the trip is already past this step (e.g. the first try got through but its
 * answer was lost), so drop it quietly. reject: the server refused it (wrong PIN), tell the driver.
 */
function classify(error: unknown): 'retry' | 'done' | 'reject' {
  if (error instanceof PhotoLost) return 'reject';
  const response = (error as { response?: { status: number; data?: { reason?: string } } } | null)?.response;
  if (!response) return 'retry';
  const { status, data } = response;
  if (status === 409) return 'done';
  if (status === 401 || status >= 500) return 'retry';
  if (status === 429) return data?.reason === 'PIN_LOCKED' ? 'reject' : 'retry';
  return 'reject';
}

const sameStep = (a: TripStep, b: TripStep) =>
  a.kind === b.kind && a.tripId === b.tripId && ('bookingId' in a ? a.bookingId : null) === ('bookingId' in b ? b.bookingId : null);

/** Shows a step the server just took on the trip screen at once, before the refetch lands. */
function applyToCache(step: QueuedStep, data: unknown) {
  if (step.kind === 'complete') return;
  const patch: Partial<DriverTripBooking> =
    step.kind === 'arrive'
      ? { driver_arrived_at: new Date().toISOString(), wait_ends_at: (data as { wait_ends_at?: string } | null)?.wait_ends_at ?? null }
      : step.kind === 'pickup' || step.kind === 'errand-pickup'
        ? { status: 'BOARDED' }
        : { status: 'COMPLETED' };
  queryClient.setQueryData<DriverTrip | null>(['current-trip'], (trip) =>
    trip && trip.id === step.tripId ? { ...trip, bookings: trip.bookings.map((b) => (b.id === step.bookingId ? { ...b, ...patch } : b)) } : trip,
  );
}

function settle(id: string, result: SubmitResult) {
  waiters.get(id)?.(result);
  waiters.delete(id);
}

async function runFlush() {
  await load();
  let changed = false;
  while (state.steps.length > 0) {
    const step = state.steps[0];
    let outcome: 'sent' | 'retry' | 'done' | 'reject';
    let data: unknown = null;
    let error: unknown = null;
    try {
      data = await send(step);
      outcome = 'sent';
    } catch (e) {
      error = e;
      outcome = classify(e);
    }

    if (outcome === 'retry') break;

    changed = true;
    const rest = state.steps.filter((s) => s.id !== step.id);
    dropPhoto(photoOf(step)); // sent, refused or no longer needed: the copy has done its job
    if (outcome === 'reject') {
      const photoLost = error instanceof PhotoLost;
      const message = photoLost ? 'The photo saved on this phone is gone. Take it again.' : authErrorMessage(error);
      setState({ steps: rest, failures: [...state.failures, { step, message, photoLost }] });
      settle(step.id, { status: 'rejected', error, message });
    } else {
      // The step went through after all (a PIN typed again, say): its old refusal no longer applies.
      if (outcome === 'sent') applyToCache(step, data);
      setState({ steps: rest, failures: state.failures.filter((f) => !sameStep(f.step, step)) });
      settle(step.id, { status: 'sent', data });
    }
    await persist();
  }

  // Anything still saved could not be sent now: tell whoever is waiting that it is queued.
  state.steps.forEach((s) => settle(s.id, { status: 'queued' }));
  if (changed) {
    queryClient.invalidateQueries({ queryKey: ['current-trip'] });
    queryClient.invalidateQueries({ queryKey: ['queue-status'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
  }
}

/** Sends every saved step, oldest first. Safe to call often; runs one pass at a time. */
export function flush(): Promise<void> {
  if (!flushing) flushing = runFlush().finally(() => (flushing = null));
  return flushing;
}

/** Saves a trip step, then tries to send it. Resolves once it is sent, refused or queued. */
export async function submit(step: TripStep): Promise<SubmitResult> {
  await load();
  // A photo is kept in the app's folder until it is sent, so a cleared cache cannot lose it.
  if ('photo' in step && step.photo) step = { ...step, photo: await keepPhoto(step.photo) };
  // A second tap on the same step while offline replaces the first (a re-typed PIN, say).
  const kept = state.steps.filter((s) => !sameStep(s, step));
  state.steps.filter((s) => sameStep(s, step)).forEach((s) => {
    settle(s.id, { status: 'queued' });
    dropPhoto(photoOf(s));
  });
  const queued: QueuedStep = { ...step, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`, queuedAt: Date.now() };
  setState({ steps: [...kept, queued] });
  await persist();

  const result = new Promise<SubmitResult>((resolve) => waiters.set(queued.id, resolve));
  const net = await NetInfo.fetch();
  if (net.isConnected === false) {
    settle(queued.id, { status: 'queued' }); // known to be offline: don't wait out a timeout
  } else {
    // A pass already running may have started before this step was added; run another after it.
    flush().then(() => (state.steps.some((s) => s.id === queued.id) ? flush() : undefined));
  }
  return result;
}

export function dismissFailure(id: string) {
  setState({ failures: state.failures.filter((f) => f.step.id !== id) });
  void persist();
}

/** Starts the background sync. Call once while a driver is signed in; returns a stop function. */
export function startOfflineSync(): () => void {
  void flush();
  const offNet = NetInfo.addEventListener((s) => {
    // Any sign of a network is worth a try: a failed pass just keeps the steps for later.
    if (s.isConnected && state.steps.length > 0) void flush();
  });
  const appState = AppState.addEventListener('change', (s) => {
    if (s === 'active' && state.steps.length > 0) void flush();
  });
  const timer = setInterval(() => {
    if (state.steps.length > 0) void flush();
  }, RETRY_MS);

  return () => {
    offNet();
    appState.remove();
    clearInterval(timer);
  };
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => state;

/** Saved steps not yet sent, and steps the server refused, for the trip screen. */
export function useOfflineQueue() {
  const s = useSyncExternalStore(subscribe, snapshot, snapshot);
  return { pending: s.steps, failures: s.failures };
}
