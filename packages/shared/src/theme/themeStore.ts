import * as SecureStore from 'expo-secure-store';
import { colorScheme, useColorScheme } from 'nativewind';
import { Platform } from 'react-native';
import { useMemo } from 'react';
import { create } from 'zustand';

import { getConfig } from '../config';
import { accentColors } from '../season/pick';
import { useSeason } from '../season/store';
import { type RoleColors, roles } from './roles';

/** What the user picked. 'system' follows the phone's light or dark setting. */
export type ThemeChoice = 'system' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';

const CHOICES: ThemeChoice[] = ['system', 'light', 'dark'];

// Per app, like the intro flag. SecureStore has no browser implementation; the web preview uses localStorage.
const key = () => `itrike.${getConfig().app}.theme`;
const web = Platform.OS === 'web';
const read = async () => (web ? (globalThis.localStorage?.getItem(key()) ?? null) : SecureStore.getItemAsync(key()));
const write = async (value: ThemeChoice) =>
  web ? globalThis.localStorage?.setItem(key(), value) : SecureStore.setItemAsync(key(), value);

let webSystemListener: { remove: () => void } | null = null;

/**
 * Tells NativeWind (and so the dark: classes, the role colors and the phone's own dialogs and
 * keyboard) which scheme to use. On a phone 'system' hands control back to the OS. The web
 * preview only adds the dark class for an explicit 'dark', so there we resolve 'system' ourselves.
 */
function apply(choice: ThemeChoice) {
  if (!web) {
    colorScheme.set(choice);
    return;
  }
  webSystemListener?.remove();
  webSystemListener = null;
  const resolve = () => {
    const system = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    colorScheme.set(choice === 'system' ? system : choice);
  };
  resolve();
  if (choice === 'system') {
    const media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
    media?.addEventListener('change', resolve);
    webSystemListener = { remove: () => media?.removeEventListener('change', resolve) };
  }
}

interface ThemeState {
  choice: ThemeChoice;
  /** False until the saved choice has been read from the device. */
  hydrated: boolean;
  /** Reads the saved choice; `fallback` is used when nothing was saved yet. */
  hydrate: (fallback: ThemeChoice) => Promise<void>;
  setChoice: (choice: ThemeChoice) => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set) => ({
  choice: 'system',
  hydrated: false,
  hydrate: async (fallback) => {
    let choice = fallback;
    try {
      const saved = await read();
      if (saved && CHOICES.includes(saved as ThemeChoice)) choice = saved as ThemeChoice;
    } catch {
      // A broken keystore just means the default theme.
    }
    apply(choice);
    set({ choice, hydrated: true });
  },
  setChoice: async (choice) => {
    apply(choice);
    set({ choice });
    try {
      await write(choice);
    } catch {
      // Not fatal: the choice still applies until the app restarts.
    }
  },
}));

/**
 * The theme in use, for code that needs real color values (navigation headers, icons, maps,
 * the status bar). Classes like bg-surface and text-ink switch on their own.
 */
export function useTheme(): {
  choice: ThemeChoice;
  scheme: ColorScheme;
  isDark: boolean;
  colors: RoleColors;
  setChoice: (choice: ThemeChoice) => Promise<void>;
} {
  const choice = useThemeStore((s) => s.choice);
  const setChoice = useThemeStore((s) => s.setChoice);
  const scheme: ColorScheme = useColorScheme().colorScheme === 'dark' ? 'dark' : 'light';
  const season = useSeason();
  // The season's accent, as in the classes (SeasonColors). The rider app uses no accent.
  const colors = useMemo(() => (season ? { ...roles[scheme], ...accentColors(season, scheme, roles[scheme]) } : roles[scheme]), [season, scheme]);
  return { choice, scheme, isDark: scheme === 'dark', colors, setChoice };
}
