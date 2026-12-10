import { accountApi, type AppLocale, useAuthStore, queryClient, useSharedLocaleStore, useTextSizeStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { ceb } from './ceb';
import { en, type StringKey } from './en';
import { fil } from './fil';
import { ilo } from './ilo';
import { filText } from './text.fil';

/**
 * App language (Account → Settings → Language), saved on the server (PATCH /me/preferences).
 * Filipino covers the menus and the whole ride (booking, the trip, safety). Cebuano and Ilocano
 * (Phase 27) cover the same strings as drafts. Anything without a translation is in English.
 * Phase 34: the language lives in the shared store, so the shared screens follow it and the phone
 * remembers it for the signed-out screens.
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

export const useLocaleStore = useSharedLocaleStore;

export function translate(locale: Locale, key: StringKey, vars?: Record<string, string | number>): string {
  let text = DICTIONARIES[locale][key] ?? en[key];
  for (const [k, v] of Object.entries(vars ?? {})) text = text.replace(`{${k}}`, String(v));
  return text;
}

/**
 * Phase 34: screen text keyed by the English itself (gettext style), for the account, help,
 * rewards, errand and booking screens. tl('Save changes') shows the Filipino from text.fil.ts,
 * or the English when there is none. Wrap English kept in tables with msg('...') and show it with
 * tl(value), so `npm run i18n:check` can still find every string that needs a translation.
 */
/** Values for {placeholders}; a missing one shows as nothing. */
export type TextVars = Record<string, string | number | null | undefined>;

const TEXT: Record<Locale, Record<string, string>> = { en: {}, fil: filText, ceb: {}, ilo: {} };

export function translateText(locale: Locale, english: string, vars?: TextVars): string {
  let text = TEXT[locale][english] ?? english;
  for (const [k, v] of Object.entries(vars ?? {})) text = text.split(`{${k}}`).join(v == null ? '' : String(v));
  return text;
}

/** tl('Save changes'), in the chosen language. */
export function useTl() {
  const locale = useLocaleStore((s) => s.locale);
  return (english: string, vars?: TextVars) => translateText(locale, english, vars);
}

/** The same outside a component (helpers, alerts); it reads the language when called. */
export const tlNow = (english: string, vars?: TextVars) => translateText(useLocaleStore.getState().locale, english, vars);

/** Marks English kept in a table for translation; returns it unchanged. Show it with tl(value). */
export const msg = <T extends string>(english: T): T => english;

/** t('account.logout'), in the language the passenger chose. */
export function useT() {
  const locale = useLocaleStore((s) => s.locale);
  return (key: StringKey, vars?: Record<string, string | number>) => translate(locale, key, vars);
}

/**
 * Picks up the saved language from /auth/me once signed in. Signed out, the language the phone
 * remembers stays. A language picked on the sign-in screen is saved to the account first.
 */
function useSyncLocale() {
  const signedIn = useAuthStore((s) => !!s.user);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me, enabled: signedIn, staleTime: 60_000 });
  const saved = me.data?.preferences?.locale;
  const textSize = me.data?.preferences?.text_size;
  useEffect(() => {
    if (!signedIn || !saved) return;
    const store = useLocaleStore.getState();
    if (store.pickedSignedOut) {
      store.clearPicked();
      if (store.locale !== saved) {
        accountApi.updatePreferences({ locale: store.locale }).then(() => queryClient.invalidateQueries({ queryKey: ['me'] }), () => undefined);
        return;
      }
    }
    if (saved in DICTIONARIES) store.setLocale(saved);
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
