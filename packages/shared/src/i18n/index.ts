import { create } from 'zustand';

import type { AppLocale } from '../api';
import { en, type SharedKey } from './en';
import { fil } from './fil';

/**
 * Phase 34: the language of the screens both apps share (sign-in, sign-up, identity check, legal,
 * update, chat, SOS). Each app's own i18n keeps this store in step with the account's saved
 * language. The last language is also remembered on the phone, so the signed-out screens use it,
 * and a language picked on the sign-in screen is saved to the account after signing in.
 * Cebuano and Ilocano fall back to English here until the native review (34.6).
 */
export type { SharedKey };

const DICTIONARIES: Record<AppLocale, Partial<Record<SharedKey, string>>> = { en, fil, ceb: {}, ilo: {} };
export const SHARED_LOCALES = Object.keys(DICTIONARIES) as AppLocale[];

interface SharedLocaleState {
  locale: AppLocale;
  /** True when the person picked a language on the sign-in screen; saved to the account at sign-in. */
  pickedSignedOut: boolean;
  setLocale: (locale: AppLocale, opts?: { pickedSignedOut?: boolean }) => void;
  clearPicked: () => void;
}

export const useSharedLocaleStore = create<SharedLocaleState>((set, get) => ({
  locale: 'en',
  pickedSignedOut: false,
  setLocale: (locale, opts) => {
    if (!(locale in DICTIONARIES)) return;
    set({ locale, pickedSignedOut: opts?.pickedSignedOut ?? get().pickedSignedOut });
  },
  clearPicked: () => set({ pickedSignedOut: false }),
}));

export function translateShared(locale: AppLocale, key: SharedKey, vars?: Record<string, string | number>): string {
  let text: string = DICTIONARIES[locale]?.[key] ?? en[key];
  for (const [k, v] of Object.entries(vars ?? {})) text = text.split(`{${k}}`).join(String(v));
  return text;
}

/** t('auth.signIn') in the shared screens, in the person's language. */
export function useSharedT() {
  const locale = useSharedLocaleStore((s) => s.locale);
  return (key: SharedKey, vars?: Record<string, string | number>) => translateShared(locale, key, vars);
}

/** For code outside React (error messages, alerts). */
export const sharedT = (key: SharedKey, vars?: Record<string, string | number>) => translateShared(useSharedLocaleStore.getState().locale, key, vars);

export { en as sharedEn, fil as sharedFil };
