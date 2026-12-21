import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { getConfig } from '../config';
import type { AuthUser } from '../types';

// Separate keys per app, so the two apps never share a session even on the same device.
const key = () => `itrike.${getConfig().app}.sanctum_token`;
const userKey = () => `itrike.${getConfig().app}.saved_user`;

// SecureStore has no browser implementation; the web preview keeps the token in localStorage.
const web = Platform.OS === 'web';

const read = async (k: string) => (web ? (globalThis.localStorage?.getItem(k) ?? null) : SecureStore.getItemAsync(k));
const write = async (k: string, value: string) => (web ? globalThis.localStorage?.setItem(k, value) : SecureStore.setItemAsync(k, value));
const remove = async (k: string) => (web ? globalThis.localStorage?.removeItem(k) : SecureStore.deleteItemAsync(k));

export const tokenStorage = {
  get: () => read(key()),
  set: (token: string) => write(key(), token),
  /** Forgets the saved user too: one is never kept without the other. */
  clear: async () => {
    await remove(key());
    await remove(userKey()).catch(() => undefined);
  },
};

/** Who was signed in last, so the app opens without signal. Lives and goes with the token. */
export const savedUser = {
  get: async (): Promise<AuthUser | null> => {
    try {
      const user = JSON.parse((await read(userKey())) ?? 'null') as AuthUser | null;
      return user?.id && user.role ? user : null;
    } catch {
      return null;
    }
  },
  /** Only the fields the app needs to open: the server also sends the address, birth date and so on. */
  set: async (user: AuthUser) => {
    const { id, full_name, first_name, middle_name, last_name, phone_number, role, toda_id, town, driver_status } = user;
    try {
      await write(userKey(), JSON.stringify({ id, full_name, first_name, middle_name, last_name, phone_number, role, toda_id, town, driver_status }));
    } catch {
      // Without it, the next start without signal asks for sign-in, as before.
    }
  },
};
