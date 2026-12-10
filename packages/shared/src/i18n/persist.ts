import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AppLocale } from '../api';
import { SHARED_LOCALES, useSharedLocaleStore } from './index';

/**
 * Remembers the language on the phone, so the signed-out screens (sign-in, sign-up) use it.
 * Per phone, not per app: someone who reads Filipino in one app reads it in the other.
 * Kept apart from the dictionaries so they load in unit tests without native modules.
 */
const KEY = 'itrike.locale';
const web = Platform.OS === 'web';
const read = async () => (web ? (globalThis.localStorage?.getItem(KEY) ?? null) : SecureStore.getItemAsync(KEY));
const write = async (v: string) => (web ? globalThis.localStorage?.setItem(KEY, v) : SecureStore.setItemAsync(KEY, v));

let restored = false;
read()
  .then((saved) => {
    // Only when nothing has picked a language yet in this launch.
    if (saved && SHARED_LOCALES.includes(saved as AppLocale) && useSharedLocaleStore.getState().locale === 'en') {
      useSharedLocaleStore.setState({ locale: saved as AppLocale });
    }
  })
  .catch(() => undefined)
  .finally(() => {
    restored = true;
  });

useSharedLocaleStore.subscribe((state, prev) => {
  if (restored && state.locale !== prev.locale) write(state.locale)?.catch(() => undefined);
});
