/** What a notification carries: its type and the ride it is about. Plain logic, no phone features. */
export interface PushData {
  type?: string | null;
  booking_id?: string | null;
}

export type PushRoute = string | { pathname: string; params: Record<string, string> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The type and ride id, or null for anything that is not one of our messages. */
export function readPush(raw: unknown): PushData | null {
  if (!raw || typeof raw !== 'object') return null;
  const { type, booking_id } = raw as Record<string, unknown>;
  if (typeof type !== 'string' || !type) return null;
  return { type, booking_id: typeof booking_id === 'string' && UUID.test(booking_id) ? booking_id : null };
}

/** The screen an inbox item is about, if any. */
export function inboxRoute(app: 'customer' | 'rider', { type, booking_id }: PushData): PushRoute | null {
  if (app === 'customer') {
    if (booking_id) return { pathname: '/booking/[id]', params: { id: booking_id } };
    if (type === 'LOST_ITEM') return '/me/help';
    if (type === 'SUPPORT_REPLY') return '/me/support';
    if (type === 'DISCOUNT_REVIEWED') return '/me/discount';
    if (type === 'REWARD' || type === 'ACHIEVEMENT') return '/me/rewards';
    if (type === 'SCHEDULED_RIDE') return '/me/booked-rides';
    if (type === 'PITAKA') return '/me/pitaka';
    return null;
  }
  if (type === 'WALLET_ADJUSTMENT') return '/me/wallet';
  if (type === 'PAYOUT') return '/me/payouts';
  if (type === 'LOST_ITEM') return '/me/lost-items';
  if (type === 'SUPPORT_REPLY') return '/me/support';
  if (type === 'INCENTIVE' || type === 'ACHIEVEMENT') return '/me/bonuses';
  if (type === 'VEHICLE_CARE') return '/me/vehicle-care';
  if (type === 'SCHEDULED_RIDE') return '/me/booked-rides';
  if (type?.startsWith('CONDUCT')) return '/me/conduct';
  if (type?.includes('DOCUMENT') || type?.includes('RENEWAL')) return '/me/documents';
  return null;
}

/**
 * Where tapping a notification goes. Null leaves the app where it is: a ride offer pops up over
 * every screen by itself.
 */
export function tapRoute(app: 'customer' | 'rider', data: PushData): PushRoute | null {
  if (app === 'rider') {
    if (data.type === 'RIDE_OFFER') return null;
    if (data.type === 'TRIP_MESSAGE' || data.type === 'TRIP_JOINED' || data.type === 'RIDE_CHECK') return '/trip';
    if (data.type === 'SELFIE_CHECK') return '/queue';
  }
  if (data.type === 'ANNOUNCEMENT') return '/'; // shown on the home screen
  return inboxRoute(app, data) ?? '/me/notifications';
}

/** The saved answers (React Query keys) a message makes old. */
export function staleKeys(app: 'customer' | 'rider', type: string | null | undefined): string[] {
  if (type === 'ANNOUNCEMENT') return ['announcements'];
  if (app === 'rider') {
    if (type === 'RIDE_OFFER') return ['queue-status', 'current-offer'];
    if (type === 'TRIP_MESSAGE' || type === 'TRIP_JOINED' || type === 'RIDE_CHECK') return ['current-trip'];
    if (type === 'SELFIE_CHECK') return ['queue-status'];
    if (type === 'SCHEDULED_RIDE') return ['driver-scheduled-rides', 'inbox'];
    if (type === 'PAYOUT') return ['payouts', 'wallet', 'inbox'];
    return ['inbox', 'me'];
  }
  if (type === 'RIDE_UPDATE' || type === 'TRIP_MESSAGE') return ['booking', 'ride-history'];
  if (type === 'RIDE_CHECK' || type === 'ERRAND') return ['booking', 'inbox'];
  if (type === 'SCHEDULED_RIDE') return ['scheduled-rides', 'booking', 'inbox'];
  if (type === 'PITAKA' || type === 'REFUND') return ['pitaka', 'fare-estimate', 'inbox'];
  return ['inbox', 'me'];
}

/** What may have moved on while the app was in the background: a ride or an offer cannot wait for the next poll. */
export const resumeKeys = (app: 'customer' | 'rider'): string[] => (app === 'rider' ? ['queue-status', 'current-offer', 'current-trip'] : ['booking']);

/** With the app open, a notification only shows when the screen does not already say it. */
export function showWhileOpen(data: PushData | null, path: string): boolean {
  if (data?.type === 'RIDE_OFFER') return false; // the offer pop-up
  if (data?.type === 'RIDE_UPDATE') return !data.booking_id || path !== `/booking/${data.booking_id}`;
  if (data?.type === 'TRIP_JOINED') return path !== '/trip';
  return true;
}
