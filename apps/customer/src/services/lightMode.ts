import { useNetInfo } from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { create } from 'zustand';

/**
 * Phase 40.3: light mode for slow connections. Ads show as text with no picture, the ads on the
 * Account tab and while searching for a driver are left out, and errand proof photos load only
 * when tapped. 'auto' turns it on by itself on a 2G or 3G mobile connection.
 * Kept on this phone (Settings → Data saver), like the light or dark choice.
 */
export type LightModeChoice = 'auto' | 'on' | 'off';

const CHOICES: LightModeChoice[] = ['auto', 'on', 'off'];
const KEY = 'itrike.customer.light-mode';
const web = Platform.OS === 'web';

interface NetShape {
  type: string;
  details?: unknown;
}

/** Whether light mode is on, for a choice and the connection the phone reports. */
export function isLight(choice: LightModeChoice, net: NetShape): boolean {
  if (choice !== 'auto') return choice === 'on';
  if (net.type !== 'cellular') return false;
  const generation = (net.details as { cellularGeneration?: string | null } | null | undefined)?.cellularGeneration;
  return generation === '2g' || generation === '3g';
}

interface State {
  choice: LightModeChoice;
  loaded: boolean;
  load: () => Promise<void>;
  setChoice: (choice: LightModeChoice) => void;
}

export const useLightModeStore = create<State>((set, get) => ({
  choice: 'auto',
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    try {
      const saved = web ? (globalThis.localStorage?.getItem(KEY) ?? null) : await SecureStore.getItemAsync(KEY);
      set({ choice: CHOICES.includes(saved as LightModeChoice) ? (saved as LightModeChoice) : 'auto', loaded: true });
    } catch {
      set({ loaded: true });
    }
  },
  setChoice: (choice) => {
    set({ choice });
    try {
      if (web) globalThis.localStorage?.setItem(KEY, choice);
      else void SecureStore.setItemAsync(KEY, choice).catch(() => undefined);
    } catch {
      // Not saved: it still applies until the app closes.
    }
  },
}));

/** True while light mode is on, by choice or (auto) because the connection is slow. */
export function useLightMode(): boolean {
  const choice = useLightModeStore((s) => s.choice);
  const load = useLightModeStore((s) => s.load);
  const net = useNetInfo();
  useEffect(() => {
    void load();
  }, [load]);
  return isLight(choice, net);
}
