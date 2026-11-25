import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * The PC's address as the app reached the Expo dev server (e.g. 192.168.0.141).
 * Lets the apps find the Laravel API on the same machine without hard-coding the LAN IP,
 * which changes whenever the router hands out a new one.
 */
export function devServerHost(): string | null {
  if (Platform.OS === 'web') return globalThis.location?.hostname ?? null;
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost;
  return hostUri ? hostUri.split(':')[0] : null;
}
