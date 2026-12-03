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

  'ads.sponsored': 'Sponsored',
  'ads.hide': 'Hide this ad for today',
  'ads.learnMore': 'Learn more',
  'ads.call': 'Call now',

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
  'account.rewards': 'Rewards',
  'account.rewards.sub': '{points} points · {n} vouchers',
  'account.rewards.invite': 'Points, promo codes and inviting friends',
  'account.rides.sub': 'Past trips, fares and your ratings',
  'account.booked': 'Booked rides',
  'account.booked.sub': 'Rides booked for later, and repeat rides',
  'account.notifications': 'Notifications',
  'account.notifications.sub': 'Refunds, lost items and other updates',
  'account.notifications.new': '{n} new',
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
  'settings.safety': 'Safety',
  'settings.autoShare': 'Share every ride automatically',
  'settings.autoShare.sub': 'Texts your emergency contacts a live link when each ride starts.',
  'settings.autoShare.footer': 'Add emergency contacts under Safety. Each ride is shared once, when you board.',
  'settings.promos.sub': 'Fare promos, new features and sponsored offers. When off, you see one small ad on the Ride tab only.',
  'settings.language': 'Language',
  'settings.language.note': 'Filipino covers the main menus so far; other screens are still in English.',
  'settings.privacy': 'Privacy',
  'settings.privacy.sub': 'Your consent, and requests about your data',
  'settings.about': 'About',
  'settings.version': 'App version',
  'settings.saveError': 'Couldn’t save. Check your connection and try again.',
  'tour.progress': 'Step {n} of {total}',
  'tour.skip': 'Skip',
  'tour.back': 'Back',
  'tour.next': 'Next',
  'tour.start': 'Show me',
  'tour.done': 'Got it',
  'tour.welcome.title': 'Welcome to iPasada!',
  'tour.welcome.body': 'Here’s a quick tour of how to book a tricycle, ride safely and get help. It takes about a minute.',
  'tour.map.title': 'Your pickup is where you are',
  'tour.map.body': 'The map follows your location, so your driver comes to you. Tap anywhere on the map to drop a pin where you’re going.',
  'tour.shortcuts.title': 'Home, Work and recent places',
  'tour.shortcuts.body': 'Save Home and Work for one-tap booking. Places you’ve been to show up here too.',
  'tour.qr.title': 'Or scan a destination poster',
  'tour.qr.body': 'TODA terminals have QR posters for common places. Scan one to set your drop-off in one go.',
  'tour.fare.title': 'Check the fare, then book',
  'tour.fare.body': 'After you choose a drop-off you see the fare first. Pick iRide (just you) or weRide (shared), how you’ll pay, and add a landmark for your driver.',
  'tour.pin.title': 'Your 4-digit boarding PIN',
  'tour.pin.body': 'Once a driver accepts, you’ll see their name, plate and a PIN. Tell the PIN to your driver only when you board, so the ride starts with the right passenger.',
  'tour.safety.title': 'Safety, always one tap away',
  'tour.safety.body': 'Add emergency contacts here. During a ride you can share your trip live, and slide SOS to alert iPasada and your contacts.',
  'tour.account.title': 'Your account',
  'tour.account.body': 'Senior, PWD or student discount, saved places, ride history and Help center live here. Replay this tour from Help center any time.',
} as const;

export type StringKey = keyof typeof en;

const fil: Partial<Record<StringKey, string>> = {
  'tab.ride': 'Sakay',
  'tab.safety': 'Kaligtasan',
  'tab.account': 'Account',

  'ads.sponsored': 'Sponsored',
  'ads.hide': 'Itago ang ad na ito ngayong araw',
  'ads.learnMore': 'Alamin pa',
  'ads.call': 'Tumawag',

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
  'account.rewards': 'Mga reward',
  'account.rewards.sub': '{points} puntos · {n} voucher',
  'account.rewards.invite': 'Puntos, promo code at pag-imbita ng kaibigan',
  'account.rides.sub': 'Mga nakaraang biyahe, pamasahe at rating mo',
  'account.booked': 'Naka-book na sakay',
  'account.booked.sub': 'Mga sakay na naka-book para sa mamaya, at mga paulit-ulit',
  'account.notifications': 'Mga abiso',
  'account.notifications.sub': 'Refund, naiwang gamit at iba pang balita',
  'account.notifications.new': '{n} bago',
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
  'settings.safety': 'Kaligtasan',
  'settings.autoShare': 'I-share ang bawat sakay',
  'settings.autoShare.sub': 'Ite-text ang live link sa mga emergency contact mo tuwing magsisimula ang sakay.',
  'settings.autoShare.footer': 'Magdagdag ng emergency contact sa Safety. Isang beses ishe-share ang bawat sakay, pagsakay mo.',
  'settings.promos.sub': 'Promo sa pamasahe, bagong feature at sponsored na alok. Kapag naka-off, isang maliit na ad lang sa Ride tab.',
  'settings.language': 'Wika',
  'settings.language.note': 'Nasa Filipino na ang mga pangunahing menu; Ingles pa ang ibang screen.',
  'settings.privacy': 'Privacy',
  'settings.privacy.sub': 'Ang pahintulot mo, at mga hiling tungkol sa data mo',
  'settings.about': 'Tungkol sa app',
  'settings.version': 'Bersyon ng app',
  'settings.saveError': 'Hindi na-save. Tingnan ang koneksyon mo at subukan ulit.',
  'tour.progress': 'Hakbang {n} sa {total}',
  'tour.skip': 'Laktawan',
  'tour.back': 'Bumalik',
  'tour.next': 'Susunod',
  'tour.start': 'Ipakita',
  'tour.done': 'Sige',
  'tour.welcome.title': 'Maligayang pagdating sa iPasada!',
  'tour.welcome.body': 'Narito ang mabilis na gabay kung paano mag-book ng tricycle, sumakay nang ligtas at humingi ng tulong. Mga isang minuto lang.',
  'tour.map.title': 'Kung nasaan ka, doon ang sundo',
  'tour.map.body': 'Sinusundan ng mapa ang lokasyon mo para sa iyo pumunta ang driver. I-tap ang mapa para mag-pin kung saan ka pupunta.',
  'tour.shortcuts.title': 'Bahay, Trabaho at mga dating lugar',
  'tour.shortcuts.body': 'I-save ang Bahay at Trabaho para isang tap na lang ang pag-book. Lalabas din dito ang mga lugar na napuntahan mo.',
  'tour.qr.title': 'O i-scan ang poster ng destinasyon',
  'tour.qr.body': 'May mga QR poster sa terminal ng TODA para sa mga karaniwang lugar. I-scan para agad maitakda ang bababaan mo.',
  'tour.fare.title': 'Tingnan ang pamasahe, saka mag-book',
  'tour.fare.body': 'Pagkapili ng bababaan, makikita mo muna ang pamasahe. Piliin ang iRide (ikaw lang) o weRide (may kasabay), paano ka magbabayad, at maglagay ng palatandaan para sa driver.',
  'tour.pin.title': 'Ang 4-digit na boarding PIN mo',
  'tour.pin.body': 'Pagtanggap ng driver, makikita mo ang pangalan niya, plaka at isang PIN. Sabihin lang ang PIN sa driver pagsakay mo, para tamang pasahero ang maisakay.',
  'tour.safety.title': 'Kaligtasan, isang tap lang',
  'tour.safety.body': 'Magdagdag ng emergency contact dito. Habang nakasakay, puwede mong i-share nang live ang biyahe at i-slide ang SOS para alertuhin ang iPasada at ang mga contact mo.',
  'tour.account.title': 'Ang iyong account',
  'tour.account.body': 'Nandito ang diskwento para sa senior, PWD o estudyante, mga naka-save na lugar, kasaysayan ng sakay at Help center. Puwedeng ulitin ang gabay na ito mula sa Help center.',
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
