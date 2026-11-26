import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { getConfig } from '../config';

// Separate keys per app, so the two apps never share a session even on the same device.
const key = () => `itrike.${getConfig().app}.sanctum_token`;

// SecureStore has no browser implementation; the web preview keeps the token in localStorage.
const web = Platform.OS === 'web';

export const tokenStorage = {
  get: async () => (web ? (globalThis.localStorage?.getItem(key()) ?? null) : SecureStore.getItemAsync(key())),
  set: async (token: string) => (web ? globalThis.localStorage?.setItem(key(), token) : SecureStore.setItemAsync(key(), token)),
  clear: async () => (web ? globalThis.localStorage?.removeItem(key()) : SecureStore.deleteItemAsync(key())),
};
