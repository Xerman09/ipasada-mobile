import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';

/**
 * Small persistent key-value store for the rider app.
 *
 * Uses MMKV in real builds (the APK), which writes synchronously, so nothing is lost if
 * the app is killed right after a step. Expo Go has no MMKV native module, so there it
 * falls back to AsyncStorage (on web both end up in localStorage).
 */
interface KeyValue {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

function mmkvStore(): KeyValue | null {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null; // Expo Go
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createMMKV } = require('react-native-mmkv') as typeof import('react-native-mmkv');
    const mmkv = createMMKV({ id: 'itrike-rider' });
    return {
      get: async (key) => mmkv.getString(key) ?? null,
      set: async (key, value) => mmkv.set(key, value),
      remove: async (key) => {
        mmkv.remove(key);
      },
    };
  } catch {
    return null;
  }
}

const asyncStore: KeyValue = {
  get: (key) => AsyncStorage.getItem(key),
  set: (key, value) => AsyncStorage.setItem(key, value),
  remove: (key) => AsyncStorage.removeItem(key),
};

export const storage: KeyValue = mmkvStore() ?? asyncStore;
