import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

/** Where a highlighted element is on screen, in window coordinates. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Per account on this device. Bump the version to show a changed tour to everyone again.
const key = (userId: string) => `itrike.customer.tour_seen.v1.${userId}`;
const web = Platform.OS === 'web';

async function readSeen(userId: string): Promise<boolean> {
  try {
    const value = web ? (globalThis.localStorage?.getItem(key(userId)) ?? null) : await SecureStore.getItemAsync(key(userId));
    return value === '1';
  } catch {
    // A broken keystore should not show the tour on every launch.
    return true;
  }
}

async function writeSeen(userId: string) {
  try {
    if (web) globalThis.localStorage?.setItem(key(userId), '1');
    else await SecureStore.setItemAsync(key(userId), '1');
  } catch {
    // Not fatal: the tour may show once more.
  }
}

interface TourState {
  /** The step on screen, or null when the tour is closed. */
  step: number | null;
  targets: Record<string, Rect>;
  setTarget: (name: string, rect: Rect | null) => void;
  start: () => void;
  goTo: (step: number) => void;
  /** Closes the tour and remembers it for this account. */
  finish: (userId: string | undefined) => void;
  /** Starts the tour once per account on this device (first sign-in). */
  startIfNew: (userId: string) => Promise<void>;
}

export const useTourStore = create<TourState>((set, get) => ({
  step: null,
  targets: {},
  setTarget: (name, rect) =>
    set((s) => {
      const targets = { ...s.targets };
      if (rect) targets[name] = rect;
      else delete targets[name];
      return { targets };
    }),
  start: () => set({ step: 0 }),
  goTo: (step) => set({ step }),
  finish: (userId) => {
    set({ step: null });
    if (userId) void writeSeen(userId);
  },
  startIfNew: async (userId) => {
    if (get().step !== null) return;
    if (!(await readSeen(userId))) set({ step: 0 });
  },
}));

