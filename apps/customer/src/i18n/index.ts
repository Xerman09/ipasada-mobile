import { accountApi, useAuthStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { create } from 'zustand';

/**
 * App language (Account → Settings → Language), saved on the server (PATCH /me/preferences).
 * Filipino covers the tab bar, the Account tab and Settings so far; any string without a
 * Filipino entry falls back to English.
 */
export type Locale = 'en' | 'fil';

const en = {
  'tab.ride': 'Ride',
  'tab.safety': 'Safety',
  'tab.account': 'Account',

  'account.basic': 'Basic account',
  'account.verified': 'Verified',
  'account.fare': '{discount} fare',
  'account.paused.title': 'Booking is paused',
  'account.paused.body': 'Your account can’t book rides right now. Contact iPasada support to have it reviewed.',
  'account.verify.title': 'Verify your identity',
  'account.verify.body': 'A selfie and one valid ID. Some cash rides need it, like rides between 9 PM and 5 AM.',
  'account.section.account': 'Account',
  'account.section.activity': 'Activity',
  'account.section.preferences': 'Preferences',
  'account.section.support': 'Support',
  'account.info': 'My information',
  'account.info.sub': 'Name, mobile number, ID verification',
  'account.places': 'Saved places',
  'account.places.empty': 'Add Home and Work for one-tap booking',
  'account.places.more': '{n} more',
  'account.contacts': 'Emergency contacts',
  'account.contacts.sub': 'Texted a live link to your ride if you press SOS',
  'account.contacts.count': '{n} of {max}',
  'account.payments': 'Payment methods',
  'account.discount': 'Fare discount',
  'account.discount.sub': 'Senior, PWD or student: 20% off',
  'account.rides': 'Ride history',
  'account.rides.sub': 'Past trips, fares and your ratings',
  'account.settings': 'Settings',
  'account.settings.sub': 'Notifications, language, app version',
  'account.privacy': 'Privacy and data',
  'account.privacy.sub': 'Your consent and how iPasada uses your data',
  'account.help': 'Help center',
  'account.safety': 'Safety',
  'account.safety.sub': 'SOS and emergency contacts',
  'account.terms': 'Terms of Service',
  'account.privacyNotice': 'Privacy notice',
  'account.logout': 'Log out',
  'account.logout.title': 'Log out of iPasada?',
  'account.logout.body': 'You’ll need to sign in again to book a ride.',
  'account.delete': 'Delete account',

  'common.cancel': 'Cancel',
  'common.cash': 'Cash',
  'common.soon': 'Soon',

  'settings.notifications': 'Notifications',
  'settings.rideUpdates': 'Ride updates',
  'settings.rideUpdates.sub': 'Driver found, arriving, trip finished. Always on.',
  'settings.promos': 'Promos and news',
  'settings.promos.sub': 'Fare promos and new features. Off unless you turn it on.',
  'settings.language': 'Language',
  'settings.language.note': 'Filipino covers the main menus so far; other screens are still in English.',
  'settings.privacy': 'Privacy',
  'settings.privacy.sub': 'Your consent, and requests about your data',
  'settings.about': 'About',
  'settings.version': 'App version',
  'settings.saveError': 'Couldn’t save. Check your connection and try again.',
} as const;

export type StringKey = keyof typeof en;

const fil: Partial<Record<StringKey, string>> = {
  'tab.ride': 'Sakay',
  'tab.safety': 'Kaligtasan',
  'tab.account': 'Account',

  'account.basic': 'Basic na account',
  'account.verified': 'Beripikado',
  'account.fare': '{discount} na pamasahe',
  'account.paused.title': 'Naka-hold ang pag-book',
  'account.paused.body': 'Hindi ka muna makaka-book ng sakay. Makipag-ugnayan sa iPasada support para ma-review ito.',
  'account.verify.title': 'I-verify ang iyong pagkakakilanlan',
  'account.verify.body': 'Isang selfie at isang valid ID. Kailangan ito sa ilang cash na sakay, gaya ng mula 9 PM hanggang 5 AM.',
  'account.section.account': 'Account',
  'account.section.activity': 'Aktibidad',
  'account.section.preferences': 'Mga kagustuhan',
  'account.section.support': 'Tulong',
  'account.info': 'Aking impormasyon',
  'account.info.sub': 'Pangalan, numero ng mobile, ID verification',
  'account.places': 'Mga naka-save na lugar',
  'account.places.empty': 'Idagdag ang Bahay at Trabaho para mabilis mag-book',
  'account.places.more': '{n} pa',
  'account.contacts': 'Mga emergency contact',
  'account.contacts.sub': 'Padadalhan ng live link ng sakay mo kapag pinindot mo ang SOS',
  'account.contacts.count': '{n} sa {max}',
  'account.payments': 'Paraan ng pagbabayad',
  'account.discount': 'Diskwento sa pamasahe',
  'account.discount.sub': 'Senior, PWD o estudyante: 20% bawas',
  'account.rides': 'Kasaysayan ng sakay',
  'account.rides.sub': 'Mga nakaraang biyahe, pamasahe at rating mo',
  'account.settings': 'Settings',
  'account.settings.sub': 'Notipikasyon, wika, bersyon ng app',
  'account.privacy': 'Privacy at data',
  'account.privacy.sub': 'Ang pahintulot mo at paano ginagamit ng iPasada ang data mo',
  'account.help': 'Help center',
  'account.safety': 'Kaligtasan',
  'account.safety.sub': 'SOS at mga emergency contact',
  'account.terms': 'Mga Tuntunin ng Serbisyo',
  'account.privacyNotice': 'Abiso sa privacy',
  'account.logout': 'Mag-log out',
  'account.logout.title': 'Mag-log out sa iPasada?',
  'account.logout.body': 'Kailangan mong mag-sign in ulit para makapag-book.',
  'account.delete': 'Burahin ang account',

  'common.cancel': 'Kanselahin',
  'common.cash': 'Cash',
  'common.soon': 'Malapit na',

  'settings.notifications': 'Mga notipikasyon',
  'settings.rideUpdates': 'Balita sa sakay',
  'settings.rideUpdates.sub': 'May driver na, paparating, tapos na ang biyahe. Laging naka-on.',
  'settings.promos': 'Promo at balita',
  'settings.promos.sub': 'Promo sa pamasahe at mga bagong feature. Naka-off maliban kung i-on mo.',
  'settings.language': 'Wika',
  'settings.language.note': 'Nasa Filipino na ang mga pangunahing menu; Ingles pa ang ibang screen.',
  'settings.privacy': 'Privacy',
  'settings.privacy.sub': 'Ang pahintulot mo, at mga hiling tungkol sa data mo',
  'settings.about': 'Tungkol sa app',
  'settings.version': 'Bersyon ng app',
  'settings.saveError': 'Hindi na-save. Tingnan ang koneksyon mo at subukan ulit.',
};

const DICTIONARIES: Record<Locale, Partial<Record<StringKey, string>>> = { en, fil };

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
  useEffect(() => {
    useLocaleStore.getState().setLocale(signedIn && saved === 'fil' ? 'fil' : 'en');
  }, [signedIn, saved]);
}

/** Mount once in the root layout, inside the QueryClientProvider. Renders nothing. */
export function LocaleSync() {
  useSyncLocale();
  return null;
}
