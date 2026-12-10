import { type AppLocale, driverApi, queryClient, useAuthStore, useSharedLocaleStore, useTextSizeStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { ceb } from './ceb';
import { en, type StringKey } from './en';
import { fil } from './fil';
import { ilo } from './ilo';

/**
 * Rider app language (Account → Language), saved on the server (PATCH /driver/preferences), as in
 * the passenger app. Filipino covers the menus and the driving screens (queue, offers, the trip).
 * Cebuano and Ilocano (Phase 27) cover the same strings as drafts. Anything without a
 * translation is in English. Phase 34: the language lives in the shared store, so the shared
 * screens follow it and the phone remembers it for the signed-out screens.
 */
export type Locale = AppLocale;
export type { StringKey };

/** Each language named in itself, so a driver can find theirs. */
export const LANGUAGES: { id: Locale; label: string; sub: string }[] = [
  { id: 'en', label: 'English', sub: 'English' },
  { id: 'fil', label: 'Filipino', sub: 'Tagalog' },
  { id: 'ceb', label: 'Bisaya', sub: 'Cebuano' },
  { id: 'ilo', label: 'Ilokano', sub: 'Ilocano' },
];

const DICTIONARIES: Record<Locale, Partial<Record<StringKey, string>>> = { en, fil, ceb, ilo };

export function setLocale(locale: Locale) {
  useSharedLocaleStore.getState().setLocale(locale);
}

export function useLocale(): Locale {
  return useSharedLocaleStore((s) => s.locale);
}

export function translate(locale: Locale, key: StringKey, vars?: Record<string, string | number>): string {
  let text = DICTIONARIES[locale][key] ?? en[key];
  for (const [k, v] of Object.entries(vars ?? {})) text = text.replace(`{${k}}`, String(v));
  return text;
}

/** t('account.wallet'), in the language the driver chose. */
export function useT() {
  const locale = useLocale();
  return (key: StringKey, vars?: Record<string, string | number>) => translate(locale, key, vars);
}

/**
 * Mount once in the root layout: picks up the saved language once signed in. Signed out, the
 * language the phone remembers stays. A language picked on the sign-in screen is saved first.
 */
export function LocaleSync() {
  const signedIn = useAuthStore((s) => !!s.user);
  const prefs = useQuery({ queryKey: ['driver-preferences'], queryFn: driverApi.preferences, enabled: signedIn, staleTime: 5 * 60_000 });
  const saved = prefs.data?.locale;
  const textSize = prefs.data?.text_size;
  useEffect(() => {
    if (!signedIn || !saved) return;
    const store = useSharedLocaleStore.getState();
    if (store.pickedSignedOut) {
      store.clearPicked();
      if (store.locale !== saved) {
        driverApi.setLocale(store.locale).then((p) => queryClient.setQueryData(['driver-preferences'], p), () => undefined);
        return;
      }
    }
    if (saved in DICTIONARIES) setLocale(saved);
  }, [signedIn, saved]);
  // Phase 27: the text size follows the account too.
  useEffect(() => {
    useTextSizeStore.getState().setSize(signedIn && textSize ? textSize : 'NORMAL');
  }, [signedIn, textSize]);
  return null;
}
