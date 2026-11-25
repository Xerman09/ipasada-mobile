import * as Application from 'expo-application';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const FALLBACK_KEY = 'itrike.device_fingerprint';
let cached: string | null = null;

/**
 * Hardware-bound identifier used for the SIM Registration Act device cap
 * (max 2 accounts per device_fingerprint).
 */
export async function getDeviceFingerprint(): Promise<string> {
  if (cached) return cached;

  let id: string | null = null;
  if (Platform.OS === 'android') {
    id = Application.getAndroidId();
  } else if (Platform.OS === 'ios') {
    id = await Application.getIosIdForVendorAsync();
  }

  if (!id) {
    // SecureStore has no browser implementation; the web preview uses localStorage.
    const store =
      Platform.OS === 'web'
        ? { get: async (k: string) => globalThis.localStorage?.getItem(k) ?? null, set: async (k: string, v: string) => globalThis.localStorage?.setItem(k, v) }
        : { get: SecureStore.getItemAsync, set: SecureStore.setItemAsync };
    id = await store.get(FALLBACK_KEY);
    if (!id) {
      id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      await store.set(FALLBACK_KEY, id);
    }
  }

  cached = `${Platform.OS}:${Device.modelName ?? 'unknown'}:${id}`;
  return cached;
}
