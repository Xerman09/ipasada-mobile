import * as SecureStore from 'expo-secure-store';

import { getConfig } from '../config';

// Separate keys per app, so the two apps never share a session even on the same device.
const key = () => `itrike.${getConfig().app}.sanctum_token`;

export const tokenStorage = {
  get: () => SecureStore.getItemAsync(key()),
  set: (token: string) => SecureStore.setItemAsync(key(), token),
  clear: () => SecureStore.deleteItemAsync(key()),
};
