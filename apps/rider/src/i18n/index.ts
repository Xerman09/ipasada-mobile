import { driverApi, useAuthStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * Rider app language (Account → Language), saved on the server (PATCH /driver/preferences), as in
 * the passenger app. Filipino covers the tab bar, the Account tab and its newer screens so far;
 * any string without a Filipino entry falls back to English.
 */
export type Locale = 'en' | 'fil';

const en = {
  'tab.dashboard': 'Dashboard',
  'tab.trips': 'My trips',
  'tab.account': 'Account',

  'account.section.driving': 'Driving',
  'account.section.money': 'Money',
  'account.section.safety': 'Safety',
  'account.section.support': 'Support',
  'account.section.legal': 'Legal',
  'account.section.app': 'App',
  'account.ratings': 'My ratings',
  'account.ratings.count': '{n} ratings from passengers',
  'account.ratings.one': '1 rating from passengers',
  'account.ratings.none': 'No ratings yet',
  'account.earnings': 'Earnings',
  'account.earnings.week': 'This week: {kept} kept from {n} passengers',
  'account.conduct': 'Conduct notices',
  'account.conduct.suspended': 'You are suspended. Tap to see why.',
  'account.conduct.count': '{n} on your record',
  'account.conduct.none': 'No warnings. Keep it up!',
  'account.conduct.new': '{n} new',
  'account.documents': 'Documents and tricycle',
  'account.documents.sub': '{toda} · body no. {body}',
  'account.booked': 'Booked rides',
  'account.booked.sub': 'Rides passengers booked ahead in your TODA',
  'account.booked.mine': '{n} accepted by you',
  'account.booked.open': '{n} open',
  'booked.tomorrow': 'Tomorrow',
  'booked.pinned': 'Pinned spot',
  'booked.bags': 'Has bags',
  'booked.accept': 'Accept',
  'booked.release': 'Can’t make it',
  'booked.mine': 'Accepted by you',
  'booked.mine.footer': 'Each one comes to you 10 minutes before pickup, like a normal ride. If you can’t make it, tap “Can’t make it” early so another driver can take it.',
  'booked.open': 'Open in your TODA',
  'booked.open.footer': 'Booked by passengers for the next 2 days.',
  'booked.empty.title': 'No booked rides',
  'booked.empty.body': 'Rides passengers book ahead in your TODA show here, for you to accept.',
  'booked.info': 'Booked rides are paid in cash. You can’t hold two rides less than 45 minutes apart.',
  'account.wallet': 'Wallet',
  'account.wallet.sub': 'Balance {balance} · top-ups, commissions, adjustments',
  'account.notifications': 'Notifications',
  'account.notifications.sub': 'Wallet changes, lost items and other updates',
  'account.notifications.new': '{n} new',
  'account.lost': 'Lost and found',
  'account.lost.sub': 'Items left in your tricycle',
  'account.bonuses': 'Bonuses',
  'account.bonuses.sub': 'Goals, streaks and boosts',
  'account.care': 'Tricycle care',
  'account.care.sub': 'Oil change, brakes, registration and fuel',
  'account.contacts': 'Emergency contacts',
  'account.contacts.count': '{n} of 3 · texted if you slide SOS',
  'account.contacts.none': 'Add someone to text if you slide SOS',
  'account.help': 'Help center',
  'account.help.sub': 'Wallet, queue, PIN, no-shows',
  'account.contact': 'Contact support',
  'account.requests': 'My requests',
  'account.terms': 'Terms of Service',
  'account.privacy': 'Privacy policy',
  'account.language': 'Language',
  'account.signout': 'Sign out',
  'account.signout.title': 'Sign out of iPasada Rider?',
  'account.signout.body': 'Leave your terminal queue first if you’re in one. You’ll need to sign in again to take rides.',
  'account.expired': 'Your {what} has expired',
  'account.expires': 'Your {what} expires in {n} days',
  'account.expires.one': 'Your {what} expires in 1 day',
  'account.expired.body': 'Your account is on hold until it’s renewed. Renew it, then send a photo from Documents.',
  'account.expires.body': 'Renew it early so you can keep driving without a break.',
  'paper.license': 'driver’s license',
  'paper.mtop': 'MTOP franchise',

  'wallet.balance': 'Wallet balance',
  'wallet.locked': 'Below ₱0.00: top up to join a queue again.',
  'wallet.history': 'Recent activity',
  'wallet.empty.title': 'No activity yet',
  'wallet.empty.body': 'Top-ups, commissions and adjustments show here.',
  'wallet.adjustment': 'Adjusted by iPasada',
  'wallet.reason': 'Reason: {reason}',
  'wallet.pending': 'Waiting for GCash or Maya to confirm',
  'wallet.footer': 'Shows the last 20. If an adjustment looks wrong, contact support.',

  'inbox.title.empty': 'No notifications',
  'inbox.body.empty': 'Wallet changes, lost items, document checks and support replies from the last 30 days show here.',
  'inbox.footer': 'Showing the last 30 days',
  'inbox.error': 'Couldn’t load your notifications',
  'common.retry': 'Try again',
  'common.today': 'Today',
  'common.yesterday': 'Yesterday',

  'lost.found': 'I found something',
  'lost.found.sub': 'Tell iPasada about an item a passenger left',
  'lost.empty.title': 'Nothing here',
  'lost.empty.body': 'Items left in your tricycle, and the ones you report, show here with where they stand.',
  'lost.mine': 'You reported this',
  'lost.passenger': 'A passenger reported this',
  'lost.ride': 'Trip on {date}',
  'lost.status.REPORTED': 'Being looked for',
  'lost.status.FOUND': 'Found',
  'lost.status.RETURNED': 'Returned',
  'lost.status.NOT_FOUND': 'Not found',
  'lost.footer': 'Keep found items safe and give them to your TODA president. They update the status in the portal.',

  'language.title': 'App language',
  'language.footer': 'Some screens are still in English.',
};

export type StringKey = keyof typeof en;

const fil: Partial<Record<StringKey, string>> = {
  'tab.dashboard': 'Dashboard',
  'tab.trips': 'Mga biyahe',
  'tab.account': 'Account',

  'account.section.driving': 'Pagmamaneho',
  'account.section.money': 'Pera',
  'account.section.safety': 'Kaligtasan',
  'account.section.support': 'Tulong',
  'account.section.legal': 'Legal',
  'account.section.app': 'App',
  'account.ratings': 'Mga rating ko',
  'account.ratings.count': '{n} rating mula sa mga pasahero',
  'account.ratings.one': '1 rating mula sa pasahero',
  'account.ratings.none': 'Wala pang rating',
  'account.earnings': 'Kita',
  'account.earnings.week': 'Ngayong linggo: {kept} ang naiuwi mula sa {n} pasahero',
  'account.conduct': 'Mga paalala sa asal',
  'account.conduct.suspended': 'Suspendido ka. I-tap para makita kung bakit.',
  'account.conduct.count': '{n} sa iyong record',
  'account.conduct.none': 'Walang babala. Ituloy mo lang!',
  'account.conduct.new': '{n} bago',
  'account.documents': 'Mga dokumento at tricycle',
  'account.documents.sub': '{toda} · body no. {body}',
  'account.booked': 'Naka-book na sakay',
  'account.booked.sub': 'Mga sakay na maagang na-book sa TODA mo',
  'account.booked.mine': '{n} tinanggap mo',
  'account.booked.open': '{n} bukas',
  'booked.tomorrow': 'Bukas',
  'booked.pinned': 'Naka-pin na lugar',
  'booked.bags': 'May bagahe',
  'booked.accept': 'Tanggapin',
  'booked.release': 'Hindi ko kaya',
  'booked.mine': 'Tinanggap mo',
  'booked.mine.footer': 'Darating ang bawat isa sa iyo 10 minuto bago ang sundo, gaya ng karaniwang sakay. Kung hindi mo kaya, i-tap agad ang “Hindi ko kaya” para makuha ng ibang driver.',
  'booked.open': 'Bukas sa TODA mo',
  'booked.open.footer': 'Na-book ng mga pasahero para sa susunod na 2 araw.',
  'booked.empty.title': 'Walang naka-book na sakay',
  'booked.empty.body': 'Dito lalabas ang mga sakay na maagang na-book sa TODA mo, para tanggapin mo.',
  'booked.info': 'Cash ang bayad sa naka-book na sakay. Hindi puwedeng dalawang sakay na wala pang 45 minuto ang pagitan.',
  'account.wallet': 'Wallet',
  'account.wallet.sub': 'Balanse {balance} · top-up, komisyon, adjustment',
  'account.notifications': 'Mga abiso',
  'account.notifications.sub': 'Pagbabago sa wallet, naiwang gamit at iba pang balita',
  'account.notifications.new': '{n} bago',
  'account.lost': 'Naiwang gamit',
  'account.lost.sub': 'Mga gamit na naiwan sa tricycle mo',
  'account.bonuses': 'Mga bonus',
  'account.bonuses.sub': 'Mga goal, streak at boost',
  'account.care': 'Alaga sa tricycle',
  'account.care.sub': 'Change oil, preno, rehistro at gasolina',
  'account.contacts': 'Mga emergency contact',
  'account.contacts.count': '{n} sa 3 · ite-text kapag ini-slide mo ang SOS',
  'account.contacts.none': 'Magdagdag ng ite-text kapag ini-slide mo ang SOS',
  'account.help': 'Help center',
  'account.help.sub': 'Wallet, pila, PIN, hindi sumipot',
  'account.contact': 'Kontakin ang support',
  'account.requests': 'Mga request ko',
  'account.terms': 'Terms of Service',
  'account.privacy': 'Privacy policy',
  'account.language': 'Wika',
  'account.signout': 'Mag-sign out',
  'account.signout.title': 'Mag-sign out sa iPasada Rider?',
  'account.signout.body': 'Umalis muna sa pila ng terminal kung nakapila ka. Kailangan mong mag-sign in ulit para makatanggap ng sakay.',
  'account.expired': 'Expired na ang {what} mo',
  'account.expires': 'Mag-e-expire ang {what} mo sa loob ng {n} araw',
  'account.expires.one': 'Mag-e-expire ang {what} mo bukas',
  'account.expired.body': 'Naka-hold ang account mo hangga’t hindi ito nare-renew. I-renew, saka magpadala ng litrato mula sa Documents.',
  'account.expires.body': 'I-renew nang maaga para tuloy-tuloy ang pagmamaneho mo.',
  'paper.license': 'lisensya',
  'paper.mtop': 'MTOP franchise',

  'wallet.balance': 'Balanse ng wallet',
  'wallet.locked': 'Mas mababa sa ₱0.00: mag-top up para makapila ulit.',
  'wallet.history': 'Mga huling galaw',
  'wallet.empty.title': 'Wala pang galaw',
  'wallet.empty.body': 'Dito lalabas ang mga top-up, komisyon at adjustment.',
  'wallet.adjustment': 'Inayos ng iPasada',
  'wallet.reason': 'Dahilan: {reason}',
  'wallet.pending': 'Hinihintay ang kumpirmasyon ng GCash o Maya',
  'wallet.footer': 'Ipinapakita ang huling 20. Kung mali ang isang adjustment, kontakin ang support.',

  'inbox.title.empty': 'Walang abiso',
  'inbox.body.empty': 'Dito lalabas ang pagbabago sa wallet, naiwang gamit, pagsusuri ng dokumento at sagot ng support sa huling 30 araw.',
  'inbox.footer': 'Ipinapakita ang huling 30 araw',
  'inbox.error': 'Hindi ma-load ang mga abiso mo',
  'common.retry': 'Subukan ulit',
  'common.today': 'Ngayon',
  'common.yesterday': 'Kahapon',

  'lost.found': 'May nakita akong gamit',
  'lost.found.sub': 'Sabihin sa iPasada ang gamit na naiwan ng pasahero',
  'lost.empty.title': 'Wala pa rito',
  'lost.empty.body': 'Dito lalabas ang mga gamit na naiwan sa tricycle mo, at ang mga ini-report mo, kasama ang status.',
  'lost.mine': 'Ikaw ang nag-report',
  'lost.passenger': 'Pasahero ang nag-report',
  'lost.ride': 'Biyahe noong {date}',
  'lost.status.REPORTED': 'Hinahanap',
  'lost.status.FOUND': 'Nakita na',
  'lost.status.RETURNED': 'Naibalik na',
  'lost.status.NOT_FOUND': 'Hindi nakita',
  'lost.footer': 'Ingatan ang nakitang gamit at ibigay sa presidente ng TODA. Sila ang nag-a-update ng status sa portal.',

  'language.title': 'Wika ng app',
  'language.footer': 'May ilang screen na nasa English pa.',
};

const DICTIONARIES: Record<Locale, Partial<Record<StringKey, string>>> = { en, fil };

// A tiny store (no extra dependency): the current language, and who to tell when it changes.
let current: Locale = 'en';
const listeners = new Set<() => void>();
export function setLocale(locale: Locale) {
  if (locale === current) return;
  current = locale;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, () => current, () => current);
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

/** Mount once in the root layout: picks up the saved language once signed in, English when signed out. */
export function LocaleSync() {
  const signedIn = useAuthStore((s) => !!s.user);
  const prefs = useQuery({ queryKey: ['driver-preferences'], queryFn: driverApi.preferences, enabled: signedIn, staleTime: 5 * 60_000 });
  const saved = prefs.data?.locale;
  useEffect(() => {
    setLocale(signedIn && saved === 'fil' ? 'fil' : 'en');
  }, [signedIn, saved]);
  return null;
}
