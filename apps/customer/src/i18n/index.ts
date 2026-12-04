import { accountApi, type AppLocale, useAuthStore, useTextSizeStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { create } from 'zustand';

import { ceb } from './ceb';
import { en, type StringKey } from './en';
import { fil } from './fil';
import { ilo } from './ilo';

/**
 * App language (Account → Settings → Language), saved on the server (PATCH /me/preferences).
 * Filipino covers the menus and the whole ride (booking, the trip, safety). Cebuano and Ilocano
 * (Phase 27) cover the same strings as drafts. Anything without a translation is in English.
 */
export type Locale = AppLocale;
export type { StringKey };

/** Each language named in itself, so a passenger can find theirs. */
export const LANGUAGES: { id: Locale; label: string; sub: string }[] = [
  { id: 'en', label: 'English', sub: 'English' },
  { id: 'fil', label: 'Filipino', sub: 'Tagalog' },
  { id: 'ceb', label: 'Bisaya', sub: 'Cebuano' },
  { id: 'ilo', label: 'Ilokano', sub: 'Ilocano' },
];

const DICTIONARIES: Record<Locale, Partial<Record<StringKey, string>>> = { en, fil, ceb, ilo };

export const useLocaleStore = create<{ locale: Locale; setLocale: (l: Locale) => void }>((set) => ({
  locale: 'en',
  setLocale: (locale) => set({ locale }),
}));

export function translate(locale: Locale, key: StringKey, vars?: Record<string, string | number>): string {
  let text = DICTIONARIES[locale][key] ?? en[key];
  for (const [k, v] of Object.entries(vars ?? {})) text = text.replace(`{${k}}`, String(v));
  return text;
}

/** t('account.logout'), in the language the passenger chose. */
export function useT() {
  const locale = useLocaleStore((s) => s.locale);
  return (key: StringKey, vars?: Record<string, string | number>) => translate(locale, key, vars);
}

/** Picks up the saved language from /auth/me once signed in, and goes back to English when signed out. */
function useSyncLocale() {
  const signedIn = useAuthStore((s) => !!s.user);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me, enabled: signedIn, staleTime: 60_000 });
  const saved = me.data?.preferences?.locale;
  const textSize = me.data?.preferences?.text_size;
  useEffect(() => {
    useLocaleStore.getState().setLocale(signedIn && saved && saved in DICTIONARIES ? saved : 'en');
  }, [signedIn, saved]);
  // Phase 27: the text size follows the account too.
  useEffect(() => {
    useTextSizeStore.getState().setSize(signedIn && textSize ? textSize : 'NORMAL');
  }, [signedIn, textSize]);
}

/** Mount once in the root layout, inside the QueryClientProvider. Renders nothing. */
export function LocaleSync() {
  useSyncLocale();
  return null;
}
