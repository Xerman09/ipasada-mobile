import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { getConfig } from '../config';

// Per app, like the session token. Bump the suffix to show a changed intro to everyone again.
const key = () => `itrike.${getConfig().app}.intro_seen.v1`;

// SecureStore has no browser implementation; the web preview uses localStorage.
const web = Platform.OS === 'web';
const read = async () => (web ? (globalThis.localStorage?.getItem(key()) ?? null) : SecureStore.getItemAsync(key()));
const write = async () => (web ? globalThis.localStorage?.setItem(key(), '1') : SecureStore.setItemAsync(key(), '1'));

interface IntroState {
  /** Null until the flag has been read from the device. */
  seen: boolean | null;
  hydrate: () => Promise<void>;
  markSeen: () => Promise<void>;
}

/** Whether this device has already shown the first-launch intro slides. */
export const useIntroStore = create<IntroState>((set, get) => ({
  seen: null,
  hydrate: async () => {
    try {
      set({ seen: (await read()) === '1' });
    } catch {
      // A broken keystore should not trap the user on the intro.
      set({ seen: true });
    }
  },
  markSeen: async () => {
    if (get().seen) return;
    set({ seen: true });
    try {
      await write();
    } catch {
      // Not fatal: the intro may show once more on the next launch.
    }
  },
}));
