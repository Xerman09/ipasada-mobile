/**
 * Typed calls to the iPasada Laravel API (/api/v1). Screens use these instead of raw URLs,
 * so a changed endpoint is fixed in one place. Shapes mirror the backend responses.
 */
import { Platform } from 'react-native';

import { getConfig } from '../config';
import { apiClient, newIdempotencyKey } from '../services/apiClient';
import type { AuthUser } from '../types';

// --- Uploads --------------------------------------------------------------------------

/** A photo to upload: a picked/captured image's uri, plus the web File when the picker gives one. */
export interface PhotoSource {
  uri: string;
  name?: string;
  mimeType?: string;
  file?: Blob;
}

/**
 * Turns a photo into a multipart part. Phones upload { uri, name, type }; browsers need a real
 * File or Blob (a web camera capture is a data: URL, which is fetched into a Blob).
 */
export async function photoPart(photo: PhotoSource, fallbackName: string): Promise<Blob | { uri: string; name: string; type: string }> {
  const type = photo.mimeType ?? 'image/jpeg';
  const name = photo.name ?? `${fallbackName}.${type === 'image/png' ? 'png' : 'jpg'}`;

  if (Platform.OS === 'web') {
    if (photo.file) return photo.file;
    const blob = await (await fetch(photo.uri)).blob();
    return new File([blob], name, { type: blob.type || type });
  }

  return { uri: photo.uri, name, type };
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

// --- Shared shapes --------------------------------------------------------------------

export type TripType = 'IRIDE' | 'WERIDE' | 'WERIDE_SHARED';
export type PaymentMethod = 'CASH' | 'GCASH' | 'MAYA' | 'PITAKA';
export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface Me extends AuthUser {
  driver_profile?: {
    driver_code: string | null;
    license_number: string | null;
    license_expiration_date: string | null;
    verification_status: string;
    rejection_reason: string | null;
    rating_avg: string;
    total_trips: number;
  } | null;
  toda_membership?: { toda_id: string; toda_name: string | null; toda_code: string | null; body_number: string } | null;
  active_vehicle?: { id: string; plate_number: string; make_model: string | null; mtop_number?: string | null; mtop_expiration_date?: string | null } | null;
  /** Passengers only (sign-up details). */
  email?: string | null;
  /** Passengers only, YYYY-MM-DD. */
  birth_date?: string | null;
  sex?: 'MALE' | 'FEMALE' | null;
  /** Passengers only: app language and notification choices. */
  preferences?: Preferences;
  /** Passengers only: Pasada Dash is on in the portal's Configuration (Phase 47). */
  game_enabled?: boolean;
  passenger_profile?: {
    kyc_tier: string;
    discount_type: string;
    discount_id_verified: boolean;
    no_show_strike_count: number;
    is_suspended: boolean;
    /** YYYY-MM-DD; the discount stops after this day (student IDs). */
    discount_expires_on?: string | null;
    address_street: string | null;
    address_barangay: string | null;
    address_city: string | null;
  } | null;
}

export interface FareQuote {
  trip_type: TripType;
  distance_meters: number;
  base_fare: number;
  excess_fare: number;
  peak_multiplier: number;
  peak_surcharge: number;
  night_differential: number;
  gross_fare: number;
  discount_type: string;
  discount_amount: number;
  total: number;
}

// --- Account --------------------------------------------------------------------------

export interface EmergencyContact {
  id: string;
  contact_name: string;
  /** Mother, spouse, friend… (optional). */
  relationship: string | null;
  contact_phone: string;
}

/** App languages (Phase 27 adds Cebuano and Ilocano). */
export type AppLocale = 'en' | 'fil' | 'ceb' | 'ilo';

/** Phase 27: how big the app's text is. */
export type TextSize = 'NORMAL' | 'LARGE' | 'XLARGE';

/** Phase 27: help a passenger needs on a ride; the same keys tag drivers who can give it. */
export type AssistanceNeed = 'WHEELCHAIR' | 'SENIOR' | 'BAGGAGE';

/** What the driver sees about the help a passenger asked for. */
export interface AssistanceLabel {
  key: AssistanceNeed;
  label: string;
}

/** PATCH /me/preferences. Ride updates are always on. */
export interface Preferences {
  locale: AppLocale;
  /** Phase 27: picked first on the fare screen. */
  assistance_needs: AssistanceNeed[];
  text_size: TextSize;
  /** Bigger buttons and fewer choices, for older passengers. */
  simple_mode: boolean;
  notify_ride_updates: true;
  notify_promos: boolean;
  /** Text emergency contacts a live link when each ride starts (Phase 19). */
  auto_share_trips: boolean;
  /** Picked first on the fare screen. */
  default_payment_method: PaymentMethod;
}

export interface Consent {
  consent_type: 'PRIVACY_POLICY' | 'TERMS_OF_SERVICE' | string;
  policy_version: string | null;
  consented_at: string;
}

/** PATCH /me/profile. Name and birthday are locked once identity is verified (Tier 2). */
export interface ProfileUpdate {
  first_name: string;
  middle_name?: string;
  last_name: string;
  birth_date: string;
  sex: 'MALE' | 'FEMALE';
  email?: string | null;
  address_street?: string;
  address_barangay: string;
  address_city: string;
}

/** Phase 33.7: a linked GCash / Maya account. Only a masked hint of the number is shown. */
export interface WalletLink {
  id: string;
  method: 'GCASH' | 'MAYA';
  status: 'PENDING' | 'ACTIVE' | 'ENDED';
  account_hint: string | null;
  linked_at: string | null;
}

/** Phase 35.3: the town a driver or passenger is in, with its hotline. */
export interface MyTown {
  name: string;
  status: 'ACTIVE' | 'SETUP' | 'PAUSED';
  hotline_phone: string | null;
  support_email: string | null;
  /** Phase 40.2: the box around the town's terminals, for saving its map. Null with no terminals. */
  area: { south: number; west: number; north: number; east: number } | null;
  /** Phase 36.1: roads in force where tricycles may not stop, for the maps. */
  restrictions: RoadRestriction[];
}

/** Phase 36.1: a road or area where tricycles may not pick up or drop off. */
export interface RoadRestriction {
  id: string;
  name: string;
  reason: string | null;
  in_force: boolean;
  /** ISO time it ends, or null until removed. */
  until: string | null;
  /** [latitude, longitude] corners, without the closing one. */
  points: [number, number][];
}

export const accountApi = {
  me: () => apiClient.get<Me>('/auth/me').then((r) => r.data),
  /** Phase 35.3: pass where the passenger is now when known; drivers use their TODA's town. */
  myTown: (at?: { latitude: number; longitude: number }) =>
    apiClient.get<{ town: MyTown | null }>('/me/town', { params: at }).then((r) => r.data.town),
  /** Phase 33.7: linked wallets; available is false when the payment gateway cannot link them. */
  walletLinks: () =>
    apiClient.get<{ available: boolean; methods: ('GCASH' | 'MAYA')[]; links: WalletLink[] }>('/me/wallet-links').then((r) => r.data),
  /** Starts linking; open auth_url so the passenger approves it in GCash or Maya. */
  linkWallet: (method: 'GCASH' | 'MAYA') =>
    apiClient.post<{ link: WalletLink; auth_url: string }>('/me/wallet-links', { method }).then((r) => r.data),
  unlinkWallet: (id: string) => apiClient.delete<{ link: WalletLink }>(`/me/wallet-links/${id}`).then((r) => r.data),
  /** Latest identity check (Tier 2 KYC); NOT_SUBMITTED when there is none. */
  kycStatus: () => apiClient.get<KycResult>('/kyc/status').then((r) => r.data),
  emergencyContacts: () => apiClient.get<EmergencyContact[]>('/me/emergency-contacts').then((r) => r.data),
  addEmergencyContact: (contact_name: string, contact_phone: string, relationship?: string) =>
    apiClient.post<EmergencyContact>('/me/emergency-contacts', { contact_name, contact_phone, relationship: relationship || undefined }).then((r) => r.data),
  updateProfile: (body: ProfileUpdate) => apiClient.patch<Me & { message: string }>('/me/profile', body).then((r) => r.data),
  updatePreferences: (
    body: Partial<Pick<Preferences, 'locale' | 'notify_promos' | 'auto_share_trips' | 'default_payment_method' | 'assistance_needs' | 'text_size' | 'simple_mode'>>,
  ) =>
    apiClient.patch<Preferences>('/me/preferences', body).then((r) => r.data),
  /** What the user agreed to at sign-up: PRIVACY_POLICY and TERMS_OF_SERVICE, with versions. */
  consents: () => apiClient.get<Consent[]>('/me/consents').then((r) => r.data),
  /** A copy of the passenger's personal data (RA 10173 right of access), as JSON. */
  dataExport: () => apiClient.get<Record<string, unknown>>('/me/data-export', { timeout: 30000 }).then((r) => r.data),
  /**
   * Erases the account (password needed). Sign out locally afterwards. A passenger with money in
   * Pitaka gets a 409 PITAKA_BALANCE until forfeitPitaka says they agree to lose it.
   */
  deleteAccount: (password: string, forfeitPitaka = false) =>
    apiClient.delete<{ message: string }>('/me', { data: { password, forfeit_pitaka: forfeitPitaka || undefined } }).then((r) => r.data),
  removeEmergencyContact: (id: string) => apiClient.delete(`/me/emergency-contacts/${id}`),
};

// --- Fare discount (senior, PWD, student) -------------------------------------------------

export type DiscountType = 'SENIOR' | 'PWD' | 'STUDENT';

export interface DiscountApplication {
  id: string;
  discount_type: DiscountType;
  id_number_last4: string;
  id_expires_on: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

export interface DiscountStatus {
  /** The discount the fare calculator applies now, if any. */
  active: { discount_type: DiscountType; expires_on: string | null } | null;
  latest_application: DiscountApplication | null;
}

/** GET/POST /me/discount: send an ID photo; an admin approves it in the portal. */
export const discountApi = {
  status: () => apiClient.get<DiscountStatus>('/me/discount').then((r) => r.data),
  apply: async (body: { discount_type: DiscountType; id_number: string; id_expires_on?: string }, idImage: PhotoSource) => {
    const form = new FormData();
    form.append('discount_type', body.discount_type);
    form.append('id_number', body.id_number);
    if (body.id_expires_on) form.append('id_expires_on', body.id_expires_on);
    form.append('id_image', (await photoPart(idImage, 'discount-id')) as any);
    return apiClient.post<DiscountStatus & { message: string }>('/me/discount', form, { ...multipart, timeout: 30000 }).then((r) => r.data);
  },
};

// --- Announcements (banners from iPasada or the TODA) -------------------------------------

export interface Announcement {
  id: string;
  title: string;
  body: string;
  kind: 'INFO' | 'PROMO';
  starts_at: string;
  ends_at: string | null;
}

export const announcementApi = {
  /** Live announcements for this person, not yet dismissed, newest first. */
  list: () => apiClient.get<Announcement[]>('/announcements').then((r) => r.data),
  dismiss: (id: string) => apiClient.post(`/announcements/${id}/dismiss`).then((r) => r.data),
};

// --- Book ahead and regular rides (Phase 20) -------------------------------------------------

export interface ScheduledRideTrip {
  pickup_latitude: number;
  pickup_longitude: number;
  pickup_address?: string | null;
  dropoff_latitude: number;
  dropoff_longitude: number;
  dropoff_address?: string | null;
  pickup_note?: string | null;
  has_baggage?: boolean;
  /** Phase 46.3: how many will ride, up to FareEstimate.max_passengers; a group needs IRIDE. */
  passenger_count?: number;
  assistance?: AssistanceNeed[];
}

export interface ScheduledRide {
  id: string;
  pickup_at: string;
  status: 'SCHEDULED' | 'DISPATCHED' | 'CANCELLED' | 'MISSED';
  status_note: string | null;
  pickup: Place;
  dropoff: Place;
  pickup_note: string | null;
  has_baggage: boolean;
  /** Phase 46.3: how many will ride; null when the passenger was not asked. */
  passenger_count?: number | null;
  assistance?: AssistanceNeed[];
  estimated_fare: number | null;
  accepted: boolean;
  /** Passenger view: the driver who accepted it in advance. */
  driver?: { first_name: string; body_number: string | null; plate_number: string | null } | null;
  booking_id?: string | null;
  repeats?: boolean;
  /** Driver view: first name only. */
  passenger?: { first_name: string };
  mine?: boolean;
}

export interface RecurringRide {
  id: string;
  /** ISO weekdays: 1 = Monday ... 7 = Sunday. */
  days: number[];
  days_label: string;
  pickup_time: string;
  pickup: Place;
  dropoff: Place;
  /** Phase 46.3: how many will ride; null when the passenger was not asked. */
  passenger_count?: number | null;
  ends_on: string | null;
  is_active: boolean;
}

export const scheduledRideApi = {
  mine: () => apiClient.get<{ rides: ScheduledRide[]; repeats: RecurringRide[] }>('/passenger/scheduled-rides').then((r) => r.data),
  /** 30 minutes to 7 days ahead; identity-verified passengers, cash. */
  book: (trip: ScheduledRideTrip, pickupAt: Date) =>
    apiClient.post<{ message: string; ride: ScheduledRide }>('/passenger/scheduled-rides', { ...trip, pickup_at: pickupAt.toISOString() }).then((r) => r.data),
  cancel: (id: string) => apiClient.post<{ message: string }>(`/passenger/scheduled-rides/${id}/cancel`).then((r) => r.data),
  repeat: (trip: ScheduledRideTrip, days: number[], pickupTime: string) =>
    apiClient.post<{ message: string; repeat: RecurringRide }>('/passenger/recurring-rides', { ...trip, days, pickup_time: pickupTime }).then((r) => r.data),
  stopRepeat: (id: string) => apiClient.delete<{ message: string }>(`/passenger/recurring-rides/${id}`).then((r) => r.data),
  /** Rider app: open booked rides in the driver's TODA (next 2 days) and the ones they accepted. */
  forDriver: () => apiClient.get<ScheduledRide[]>('/driver/scheduled-rides').then((r) => r.data),
  accept: (id: string) => apiClient.post<{ message: string; ride: ScheduledRide }>(`/driver/scheduled-rides/${id}/accept`).then((r) => r.data),
  release: (id: string) => apiClient.post<{ message: string }>(`/driver/scheduled-rides/${id}/release`).then((r) => r.data),
};

// --- Notifications inbox (both apps) and lost items (passenger) ------------------------------

export interface InboxNotification {
  id: string;
  /** For example REFUND, LOST_ITEM, DISCOUNT_REVIEWED, SUPPORT_REPLY. */
  type: string | null;
  title: string;
  body: string;
  data: { booking_id?: string; lost_item_id?: string; ticket_id?: string; application_id?: string } | null;
  read: boolean;
  created_at: string;
}

export const inboxApi = {
  /** The last 30 days, newest first. */
  list: () => apiClient.get<{ unread: number; data: InboxNotification[] }>('/me/notifications').then((r) => r.data),
  markRead: () => apiClient.post<{ unread: number }>('/me/notifications/read').then((r) => r.data),
};

export type LostItemStatus = 'REPORTED' | 'FOUND' | 'RETURNED' | 'NOT_FOUND';

export interface LostItemReport {
  id: string;
  description: string;
  status: LostItemStatus;
  note: string | null;
  ride: { id: string; date: string | null; dropoff: string | null } | null;
  reported_at: string;
  updated_at: string;
}

export const lostItemApi = {
  /** The passenger's own reports (made through Help → Report a problem → Lost item). */
  mine: () => apiClient.get<LostItemReport[]>('/me/lost-items').then((r) => r.data),
};

// --- Ads (passenger app; campaigns approved in the portal) ----------------------------------

/** Spots in the passenger app where an ad can show. Never during a trip, SOS, sign-up or payment. */
export type AdPlacement = 'RIDE_HOME' | 'SEARCHING' | 'TRIP_DONE' | 'ACCOUNT';

export interface Ad {
  id: string;
  placement: AdPlacement;
  sponsor: string | null;
  title: string;
  body: string | null;
  /** Relative to the server; see adImageUrl(). */
  image_path: string | null;
  cta_label: string | null;
  /** An https link, or tel: for a phone number. */
  cta_url: string | null;
  toda_id: string | null;
}

export interface AdEvent {
  /** Made on the phone, so a retried batch is not counted twice. */
  id: string;
  campaign_id: string;
  type: 'VIEW' | 'TAP' | 'HIDE';
  placement: AdPlacement;
  toda_id: string | null;
  occurred_at: string;
}

export const adApi = {
  /** The ad for this spot, or null. The location is rounded to about 100 m before it is sent. */
  get: (placement: AdPlacement, at?: { latitude: number; longitude: number } | null) =>
    apiClient
      .get<{ ad: Ad | null }>('/ads', {
        params: { placement, ...(at ? { lat: at.latitude.toFixed(3), lng: at.longitude.toFixed(3) } : {}) },
      })
      .then((r) => r.data.ad),
  sendEvents: (events: AdEvent[]) => apiClient.post<{ saved: number }>('/ads/events', { events }).then((r) => r.data),
};

/** The full image address: the API server without /api/v1, plus the path. */
export function adImageUrl(path: string | null): string | null {
  if (!path) return null;
  return getConfig().apiUrl.replace(/\/api\/v\d+\/?$/, '') + path;
}

// --- Support (Help center) ----------------------------------------------------------------

export type SupportCategory = 'RIDE_ISSUE' | 'LOST_ITEM' | 'PAYMENT' | 'SAFETY' | 'ACCOUNT' | 'OTHER';

export interface SupportTicket {
  id: string;
  category: SupportCategory;
  message: string;
  booking_id: string | null;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  reply: string | null;
  replied_at: string | null;
  created_at: string;
  /** Phase 26: who answers it (a TODA or iPasada support) and by when. */
  owner: 'IPASADA' | 'TODA';
  owner_label: string;
  /** Null once resolved. */
  due_at: string | null;
  is_late: boolean;
  resolved_at: string | null;
  /** Each step so far, oldest first. */
  steps: SupportTicketStep[];
  rating: number | null;
  rating_comment: string | null;
  /** True when resolved and not yet rated. */
  can_rate: boolean;
}

export interface SupportTicketStep {
  kind: string;
  label: string;
  note: string | null;
  at: string;
}

/** Requests to iPasada support; staff answer in the portal's Support inbox. */
export const supportApi = {
  list: () => apiClient.get<SupportTicket[]>('/me/support-tickets').then((r) => r.data),
  create: (body: { category: SupportCategory; message: string; booking_id?: string }) =>
    apiClient.post<{ message: string; ticket: SupportTicket }>('/me/support-tickets', body).then((r) => r.data),
  /** Rate how a resolved request was handled (once). */
  rate: (id: string, body: { rating: number; comment?: string }) =>
    apiClient.post<{ message: string; ticket: SupportTicket }>(`/me/support-tickets/${id}/rating`, body).then((r) => r.data),
};

// --- Driver ---------------------------------------------------------------------------

export interface QueueStatus {
  in_queue: boolean;
  queue_id?: string;
  status?: 'WAITING' | 'OFFERED';
  position?: number;
  drivers_ahead?: number;
  estimated_wait_minutes?: number;
  joined_at?: string;
  check_in_method?: 'GPS' | 'QR';
  /** Set while a mid-shift selfie is needed (Phase 19); send it before this time. */
  selfie_check_due_at?: string | null;
  /** Set when a heartbeat took the driver out of line, for example SELFIE_CHECK_MISSED. */
  removed_reason?: string;
  message?: string;
  terminal?: {
    id: string;
    name: string;
    drivers_in_line: number;
    allowed_distance_meters: number;
    your_distance_meters: number | null;
    last_heartbeat_at: string | null;
    minutes_per_departure: number;
  };
}

/** GET /driver/queue/terminals: the driver's TODA terminals, nearest first. */
export interface TerminalOption extends LatLng {
  id: string;
  name: string;
  drivers_in_line: number;
  allowed_distance_meters: number;
  your_distance_meters: number | null;
  can_join: boolean;
  reason: string | null;
  message: string | null;
}

/** One row of the live queue board (TerminalQueueUpdated on private-terminal.{id}). */
export interface QueueBoardRow {
  id: string;
  terminal_id: string;
  position: number;
  status: 'WAITING' | 'OFFERED';
  driver_id: string;
  body_number: string;
}

/** A ride offer (DispatchOfferSent on private-driver.{id}, or GET /driver/offers/current). Never has the PIN. */
// --- Pabili and padala (Phase 24) -----------------------------------------------------------

/** PABILI: the driver buys items and brings them. PADALA: the driver carries a parcel. */
export type ErrandKind = 'PABILI' | 'PADALA';

export interface ErrandRequest {
  kind: ErrandKind;
  /** What to buy (pabili) or what the parcel is (padala), up to 500 characters. */
  items: string;
  /** PABILI: the most the passenger will pay for the items (cash only). */
  budget?: number;
  /** PADALA: who receives the parcel. */
  recipient_name?: string;
  recipient_phone?: string;
}

export type ItemRefundReason = 'WRONG_ITEMS' | 'MISSING_ITEMS' | 'DAMAGED' | 'NOT_DELIVERED';

/** Phase 38.2: a pabili's item cost asked back; an admin decides with the photos. */
export interface ItemRefund {
  id: string;
  reason: ItemRefundReason;
  reason_label: string;
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REFUNDED' | 'DECLINED';
  status_label: string;
  decision_note: string | null;
  created_at: string;
}

export interface Errand {
  id: string;
  kind: ErrandKind;
  items?: string;
  budget?: number | null;
  /** Included in the booking's fare. */
  errand_fee: number;
  recipient_name?: string | null;
  recipient_phone?: string | null;
  /** Phase 38.1, PADALA: the driver must enter the receiver's code at drop-off. */
  needs_delivery_code?: boolean;
  /** Phase 38.1: only in the sender's own booking; the receiver gets it by text. */
  delivery_code?: string | null;
  /** Phase 38.2: the pabili's item refund, if asked, and whether one can still be asked. */
  item_refund?: ItemRefund | null;
  can_ask_refund?: boolean;
  /** PABILI: what the items cost, from the receipt; paid back to the driver in cash. */
  item_cost: number | null;
  /** What the passenger hands the driver at delivery: fare plus items. */
  amount_due?: number;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  /** Short-lived links to the proof photos. */
  pickup_photo_url?: string | null;
  delivery_photo_url?: string | null;
  anonymised?: boolean;
}

export const ERRAND_LABELS: Record<ErrandKind, string> = { PABILI: 'Pabili', PADALA: 'Padala' };

export interface RideOffer {
  offer_id: string;
  booking_id: string;
  trip_type: TripType;
  pickup: Place;
  dropoff: Place;
  fare: number;
  has_baggage: boolean;
  /** Phase 46.3: how many will ride; null when the passenger was not asked. */
  passenger_count?: number | null;
  /** Phase 27: help the passenger asked for. */
  assistance?: AssistanceLabel[];
  /** The passenger's landmark or instruction for the pickup, if any. */
  pickup_note: string | null;
  pickup_distance_meters: number | null;
  ride_distance_meters: number;
  /** Phase 24: set for a pabili or padala. */
  errand?: { kind: ErrandKind; items: string; budget: number | null; errand_fee: number } | null;
  expires_in: number;
  offered_at: string | null;
}

export interface AcceptedRide {
  message: string;
  trip: { id: string; status: string; trip_type: TripType };
  booking: { id: string; pickup: Place; dropoff: Place; fare: number; has_baggage: boolean; passenger_count?: number | null; assistance?: AssistanceLabel[]; pickup_note: string | null; errand?: Errand | null };
}

export interface Wallet {
  balance: number;
  is_locked: boolean;
  message: string | null;
  /** type is EARNING, COMMISSION, TOPUP, ADJUSTMENT and so on; source ADMIN marks a portal adjustment. */
  transactions: { id: string; amount: string; type: string; source?: string | null; description: string | null; created_at: string }[];
  /** Phase 33.5: GCash / Maya top-ups are offered only when the server has a payment gateway. */
  online_top_up?: { available: boolean; methods: ('GCASH' | 'MAYA')[]; min: number; max: number };
  pending_top_ups?: { id: string; provider: 'GCASH' | 'MAYA'; amount: string; created_at: string }[];
}

/** GET /driver/lost-items: things left in this driver's tricycle. The passenger is never named. */
export interface DriverLostItem {
  id: string;
  description: string;
  status: 'REPORTED' | 'FOUND' | 'RETURNED' | 'NOT_FOUND';
  note: string | null;
  /** True for the driver's own "I found something" reports. */
  reported_by_me: boolean;
  ride: { id: string; date: string | null; dropoff: string | null } | null;
  reported_at: string;
}

/** One passenger on the driver's current trip (GET /driver/trips/current, Task 9.6). */
export interface DriverTripBooking {
  id: string;
  status: 'ACCEPTED' | 'BOARDED' | 'COMPLETED' | 'NO_SHOW';
  trip_type: TripType;
  fare: number;
  /** Phase 45.7: already paid by GCash, Maya or Pitaka, and the cash still to collect (with pabili items). */
  paid_in_app?: number;
  cash_due?: number;
  has_baggage: boolean;
  /** Phase 46.3: how many will ride; null when the passenger was not asked. */
  passenger_count?: number | null;
  /** Phase 27: help the passenger asked for. */
  assistance?: AssistanceLabel[];
  pickup_note: string | null;
  /** Phase 21: APP, or WALK_IN / HOTLINE / SMS for a rider without the app (no chat; the dispatcher or a text gave them the PIN). */
  channel?: 'APP' | 'WALK_IN' | 'HOTLINE' | 'SMS';
  passenger: { name: string };
  pickup: Place | null;
  dropoff: Place | null;
  driver_arrived_at: string | null;
  wait_ends_at: string | null;
  boarded_at: string | null;
  dropped_off_at: string | null;
  /** Phase 24: a pabili or padala (photo at pickup and delivery instead of a PIN). */
  errand?: Errand | null;
  /** Phase 39.4: booked by text to an unknown place: the driver enters the fare at drop-off. */
  fare_at_dropoff?: boolean;
  /** Phase 39.5: the masked Call button is on. */
  can_call?: boolean;
}

export interface DriverTrip {
  id: string;
  trip_type: TripType;
  status: 'ASSIGNED' | 'DRIVER_ARRIVED' | 'IN_PROGRESS';
  terminal: { id: string; name: string } | null;
  started_at: string | null;
  bookings: DriverTripBooking[];
  /** Phase 19: an open "Is everything OK?" check, and unread chat per booking id. */
  safety?: { ride_check: RideCheck | null; unread_messages: Record<string, number> };
}

/** "Is everything OK?" when a trip stopped or left its route (Phase 19). */
export interface RideCheck {
  id: string;
  trip_id: string;
  reason: 'STATIONARY' | 'ROUTE_DEVIATION';
  message: string;
  status: 'OPEN' | 'OK' | 'HELP' | 'NO_ANSWER' | 'CHECKED';
  answered: boolean;
  asked_at: string;
}

export interface TripChatMessage {
  id: string;
  from: 'PASSENGER' | 'DRIVER';
  mine: boolean;
  body: string;
  read: boolean;
  created_at: string;
}

/** Shown on the passenger's booking: the open ride check and the chat with the driver. */
export interface BookingSafety {
  ride_check: RideCheck | null;
  can_chat: boolean;
  unread_messages: number;
}

export interface TripCompleted {
  message: string;
  passengers: number;
  gross_fare: number;
  commission: number;
  wallet: { balance: number; is_locked: boolean } | null;
}

export interface DriverTripSummary {
  id: string;
  trip_type: TripType;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  commission: number | null;
  bookings: { id: string; status: string; fare: number; anonymised: boolean; passenger: { name: string } }[];
}

/** GET /driver/ratings: passengers stay anonymous. */
export interface DriverRatings {
  average: number | null;
  total: number;
  breakdown: Record<'5' | '4' | '3' | '2' | '1', number>;
  recent: { rating: number; comment: string | null; created_at: string }[];
}

/** GET /driver/earnings?days=7|30: per Philippine day, newest first. */
export interface DriverEarnings {
  days: 7 | 30;
  totals: { passengers: number; fares: number; commission: number; bonus: number; kept: number };
  by_day: { day: string; passengers: number; fares: number; commission: number; bonus: number; kept: number }[];
}

/** GET /driver/earnings/year?year=: month by month (Phase 22). kept = fares - commission + bonus. */
export interface DriverEarningsYear {
  year: number;
  generated_at: string;
  totals: { passengers: number; fares: number; commission: number; bonus: number; kept: number };
  by_month: { month: string; label: string; passengers: number; fares: number; commission: number; bonus: number; kept: number }[];
}

/** A goal ("20 passengers today") or a streak, with today's or this week's progress. */
export interface IncentiveGoal {
  id: string;
  kind: 'GOAL' | 'STREAK';
  name: string;
  description: string;
  amount: number;
  funded_by: 'IPASADA' | 'TODA';
  period: 'DAY' | 'WEEK';
  target: number;
  done: number;
  remaining: number;
  earned: boolean;
  streak_days: number | null;
  /** Days in a row so far that reached the daily goal. */
  streak_run: number | null;
  ends_at: string | null;
}

/** GET /driver/demand-hint (Phase 36.5): where rides usually start at this hour. */
export interface DemandHint {
  label: string;
  latitude: number;
  longitude: number;
  /** Average rides starting there in this hour over recent weeks. */
  usual_per_hour: number;
  hour: number;
}

/** GET /driver/incentives (Phase 22). iPasada bonuses go to the wallet; TODA bonuses are paid in cash. */
export interface DriverIncentives {
  goals: IncentiveGoal[];
  boosts: { id: string; name: string; description: string; amount: number; funded_by: 'IPASADA' | 'TODA'; on_now: boolean; ends_at: string | null }[];
  week_total: number;
  recent: { id: string; name: string | null; kind: 'GOAL' | 'STREAK' | 'BOOST' | null; amount: number; funded_by: 'IPASADA' | 'TODA'; paid: boolean; created_at: string }[];
}

export type VehicleCareKind = 'OIL_CHANGE' | 'BRAKES' | 'TIRES' | 'REGISTRATION' | 'OTHER';

/** A maintenance reminder. state: UNSET (not enough to tell), OK, SOON or OVERDUE. */
export interface VehicleCareItem {
  id: string;
  kind: VehicleCareKind;
  label: string;
  every_days: number | null;
  every_km: number | null;
  last_done_on: string | null;
  last_done_km: number | null;
  fixed_due_on: string | null;
  due_on: string | null;
  days_left: number | null;
  due_km: number | null;
  km_left: number | null;
  state: 'UNSET' | 'OK' | 'SOON' | 'OVERDUE';
}

export interface FuelSummary {
  month_spent: number;
  month_liters: number;
  km_per_liter: number | null;
  latest_km: number | null;
}

/** GET /driver/vehicle-care: reminders, this month's fuel, and the last 30 fill-ups. */
export interface VehicleCare {
  items: VehicleCareItem[];
  fuel: FuelSummary;
  fuel_logs: { id: string; filled_on: string; liters: number; amount: number; odometer_km: number | null }[];
}

/** Papers a working driver renews from the app. */
export type RenewableType = 'LTO_LICENSE' | 'NBI_CLEARANCE' | 'MTOP_FRANCHISE';

export interface Renewal {
  id: string;
  document_type: RenewableType;
  expiration_date: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

/** GET /driver/renewals: each renewable paper's current expiry, and recent renewals (newest first). */
export interface RenewalStatus {
  papers: { document_type: RenewableType; expires_on: string | null }[];
  renewals: Renewal[];
}

/** A warning or suspension on the driver's record (GET /driver/conduct). No staff names. */
export interface ConductNotice {
  id: string;
  action: 'WARNING' | 'SUSPENSION';
  category: 'SAFETY' | 'RUDENESS' | 'OVERCHARGING' | 'ROUTE' | 'NO_SHOW' | 'OTHER';
  reason: string;
  suspended_until: string | null;
  /** A suspension still in force. */
  active: boolean;
  lifted_at: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

/** Phase 37.6: a review opened by repeated passenger complaints, and the driver's side of it. */
export interface ConductReview {
  id: string;
  status: 'OPEN' | 'CLOSED';
  /** For example "3 complaints in 30 days." */
  reason: string;
  opened_at: string;
  response: string | null;
  responded_at: string | null;
  /** Open reviews take (and can change) the driver's side until they close. */
  can_respond: boolean;
  outcome: string | null;
  closed_at: string | null;
}

export interface ConductNotices {
  unread: number;
  active_suspension: ConductNotice | null;
  notices: ConductNotice[];
  /** Phase 37.6: open reviews, then the last few closed ones. */
  reviews: ConductReview[];
  /** Open reviews the driver hasn't answered yet. */
  reviews_waiting: number;
}

export const driverApi = {
  ratings: () => apiClient.get<DriverRatings>('/driver/ratings').then((r) => r.data),
  renewals: () => apiClient.get<RenewalStatus>('/driver/renewals').then((r) => r.data),
  conduct: () => apiClient.get<ConductNotices>('/driver/conduct').then((r) => r.data),
  acknowledgeConduct: (id: string) => apiClient.post<ConductNotice>(`/driver/conduct/${id}/acknowledge`).then((r) => r.data),
  /** Phase 37.6: the driver's side of an open review, shown to the TODA and iPasada. */
  respondToReview: (id: string, response: string) => apiClient.post<ConductReview>(`/driver/conduct/reviews/${id}/response`, { response }).then((r) => r.data),
  /** A renewed paper; it counts once an admin approves it in the portal. */
  renew: async (type: RenewableType, expirationDate: string, photo: PhotoSource) => {
    const form = new FormData();
    form.append('document_type', type);
    form.append('expiration_date', expirationDate);
    form.append('file', (await photoPart(photo, type.toLowerCase())) as any);
    return apiClient.post<{ message: string; renewal: Renewal }>('/driver/renewals', form, { ...multipart, timeout: 30000 }).then((r) => r.data);
  },
  earnings: (days: 7 | 30 = 7) => apiClient.get<DriverEarnings>('/driver/earnings', { params: { days } }).then((r) => r.data),
  earningsYear: (year: number) => apiClient.get<DriverEarningsYear>('/driver/earnings/year', { params: { year } }).then((r) => r.data),
  /** A 30-minute link to the printable yearly summary, opened in the phone's browser. */
  earningsYearLink: (year: number) =>
    apiClient.post<{ year: number; url: string; csv_url: string; expires_in: number }>('/driver/earnings/year/link', { year }).then((r) => r.data),
  incentives: () => apiClient.get<DriverIncentives>('/driver/incentives').then((r) => r.data),
  demandHint: () => apiClient.get<{ hint: DemandHint | null }>('/driver/demand-hint').then((r) => r.data.hint),
  vehicleCare: () => apiClient.get<VehicleCare>('/driver/vehicle-care').then((r) => r.data),
  addCareItem: (body: { label: string; every_days?: number | null; every_km?: number | null }) =>
    apiClient.post<{ item: VehicleCareItem }>('/driver/vehicle-care', body).then((r) => r.data.item),
  updateCareItem: (id: string, body: { every_days?: number | null; every_km?: number | null; last_done_on?: string | null; last_done_km?: number | null; due_on?: string | null }) =>
    apiClient.put<{ item: VehicleCareItem }>(`/driver/vehicle-care/${id}`, body).then((r) => r.data.item),
  careDone: (id: string, body: { odometer_km?: number | null; due_on?: string | null } = {}) =>
    apiClient.post<{ item: VehicleCareItem }>(`/driver/vehicle-care/${id}/done`, body).then((r) => r.data.item),
  removeCareItem: (id: string) => apiClient.delete(`/driver/vehicle-care/${id}`).then(() => undefined),
  addFuel: (body: { filled_on: string; liters: number; amount: number; odometer_km?: number | null }) =>
    apiClient.post<{ id: string; fuel: FuelSummary }>('/driver/fuel-logs', body).then((r) => r.data),
  removeFuel: (id: string) => apiClient.delete(`/driver/fuel-logs/${id}`).then(() => undefined),
  wallet: () => apiClient.get<Wallet>('/driver/wallet').then((r) => r.data),
  /** Phase 33.5: starts a GCash / Maya top-up; open checkout_url to pay. Credited when the gateway confirms. */
  topUp: (amount: number, provider: 'GCASH' | 'MAYA') =>
    apiClient
      .post<{ message: string; top_up: { id: string; status: string }; checkout_url: string | null }>('/driver/wallet/topup', { amount, provider })
      .then((r) => r.data),
  lostItems: () => apiClient.get<DriverLostItem[]>('/driver/lost-items').then((r) => r.data),
  preferences: () => apiClient.get<{ locale: AppLocale; text_size: TextSize }>('/driver/preferences').then((r) => r.data),
  setLocale: (locale: AppLocale) => apiClient.patch<{ locale: AppLocale; text_size: TextSize }>('/driver/preferences', { locale }).then((r) => r.data),
  setTextSize: (text_size: TextSize) => apiClient.patch<{ locale: AppLocale; text_size: TextSize }>('/driver/preferences', { text_size }).then((r) => r.data),
  queueStatus: () => apiClient.get<QueueStatus>('/driver/queue/status').then((r) => r.data),
  trips: (page = 1) =>
    apiClient.get<{ data: DriverTripSummary[]; meta: { total: number; last_page: number } }>('/driver/trips', { params: { page } }).then((r) => r.data),
  terminals: (at?: LatLng) => apiClient.get<TerminalOption[]>('/driver/queue/terminals', { params: at }).then((r) => r.data),
  /** Gate 6: joining needs a live pre-shift selfie and the driver's real position at the terminal. */
  joinQueue: async (terminalId: string, at: LatLng & { is_mock_gps: boolean }, selfie: PhotoSource) => {
    const form = new FormData();
    form.append('terminal_id', terminalId);
    form.append('latitude', String(at.latitude));
    form.append('longitude', String(at.longitude));
    form.append('is_mock_gps', at.is_mock_gps ? '1' : '0');
    form.append('selfie_image', (await photoPart(selfie, 'pre-shift-selfie')) as any);
    return apiClient.post<QueueStatus & { message: string }>('/driver/queue/join', form, { ...multipart, timeout: 30000 }).then((r) => r.data);
  },
  heartbeat: (at: LatLng & { is_mock_gps: boolean }) => apiClient.post<QueueStatus>('/driver/queue/heartbeat', at).then((r) => r.data),
  /** The mid-shift selfie (Phase 19), compared with the license photo like the pre-shift one. */
  selfieCheck: async (selfie: PhotoSource) => {
    const form = new FormData();
    form.append('selfie_image', (await photoPart(selfie, 'mid-shift-selfie')) as any);
    return apiClient.post<QueueStatus & { message: string }>('/driver/queue/selfie-check', form, { ...multipart, timeout: 30000 }).then((r) => r.data);
  },
  leaveQueue: () => apiClient.post<{ message: string }>('/driver/queue/leave').then((r) => r.data),
  currentOffer: () => apiClient.get<{ offer: RideOffer | null }>('/driver/offers/current').then((r) => r.data.offer),
  acceptOffer: (offerId: string) => apiClient.post<AcceptedRide>(`/driver/offers/${offerId}/accept`).then((r) => r.data),
  declineOffer: (offerId: string) => apiClient.post<{ message: string }>(`/driver/offers/${offerId}/decline`).then((r) => r.data),
  sendLocation: (fix: LatLng & { speed_kmh?: number | null; heading?: number | null; is_mock_gps: boolean }) =>
    apiClient.post('/driver/location', fix).then((r) => r.data),
  currentTrip: () => apiClient.get<{ trip: DriverTrip | null }>('/driver/trips/current').then((r) => r.data.trip),
  arrive: (tripId: string, bookingId: string) =>
    apiClient.post<{ message: string; wait_ends_at: string }>(`/driver/trips/${tripId}/arrive`, { booking_id: bookingId }).then((r) => r.data),
  /**
   * happenedAt (Phase 40.1): when the driver tapped it, for a step saved offline and sent later.
   * The server keeps it if it is believable, so the record shows the real time.
   */
  pickup: (bookingId: string, pin: string, happenedAt?: string) =>
    apiClient.post<{ message: string }>(`/driver/bookings/${bookingId}/pickup`, { boarding_pin: pin, happened_at: happenedAt }).then((r) => r.data),
  /**
   * Phase 24: an errand needs a delivery photo. amount_due adds pabili items to the fare.
   * Phase 38.1: a padala also needs the receiver's 4-digit code.
   */
  dropoff: async (bookingId: string, photo?: PhotoSource, happenedAt?: string, deliveryCode?: string, fare?: number) => {
    type Res = { message: string; passengers_remaining: number; fare?: number; amount_due?: number; paid_by_pitaka?: number; bonus?: number };
    if (!photo) return apiClient.post<Res>(`/driver/bookings/${bookingId}/dropoff`, { happened_at: happenedAt, fare }).then((r) => r.data);
    const form = new FormData();
    form.append('photo', (await photoPart(photo, 'delivery')) as any);
    if (happenedAt) form.append('happened_at', happenedAt);
    if (deliveryCode) form.append('delivery_code', deliveryCode);
    return apiClient.post<Res>(`/driver/bookings/${bookingId}/dropoff`, form, { ...multipart, timeout: 30000 }).then((r) => r.data);
  },
  /** Phase 39.4: the most the driver may charge a text rider with no known drop-off, for the distance so far. */
  fareLimit: (bookingId: string) =>
    apiClient.get<{ max: number; distance_km: number; from_gps: boolean; minimum: number }>(`/driver/bookings/${bookingId}/fare-limit`).then((r) => r.data),
  /** Phase 24: photo of the parcel, or of the items with the receipt, and for pabili what they cost. */
  errandPickup: async (bookingId: string, photo: PhotoSource, itemCost?: number, happenedAt?: string) => {
    const form = new FormData();
    form.append('photo', (await photoPart(photo, 'pickup')) as any);
    if (itemCost != null) form.append('item_cost', String(itemCost));
    if (happenedAt) form.append('happened_at', happenedAt);
    return apiClient
      .post<{ message: string; errand: Errand }>(`/driver/bookings/${bookingId}/errand-pickup`, form, { ...multipart, timeout: 30000 })
      .then((r) => r.data);
  },
  noShow: (bookingId: string, at: LatLng & { is_mock_gps: boolean }) =>
    apiClient.post<{ message: string; queue_restored: boolean }>(`/driver/bookings/${bookingId}/no-show`, at).then((r) => r.data),
  completeTrip: (tripId: string, happenedAt?: string) =>
    apiClient.post<TripCompleted>(`/driver/trips/${tripId}/complete`, { happened_at: happenedAt }).then((r) => r.data),
};

// --- Driver onboarding (gates 1-4) ------------------------------------------------------

export type DocumentType = 'LTO_LICENSE' | 'NBI_CLEARANCE' | 'MTOP_FRANCHISE' | 'VEHICLE_OR' | 'VEHICLE_CR' | 'TODA_ENDORSEMENT';
export type VerificationStatus = 'DRAFT' | 'SUBMITTED' | 'ENDORSED_BY_TODA' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'EXPIRED';

export interface OnboardingProgress {
  verification_status: VerificationStatus | null;
  rejection_reason: string | null;
  gates: { profile: boolean; kyc: boolean; documents: boolean; vehicle: boolean };
  missing: string[];
  missing_documents: DocumentType[];
  toda: { toda_id: string; name: string | null; requested_body_number: string; endorsed: boolean } | null;
  documents: { id: string; document_type: DocumentType; expiration_date: string | null; is_verified: boolean; uploaded_at: string }[];
  vehicle: { id: string; plate_number: string; mtop_number: string; mtop_expiration_date: string; make_model: string | null } | null;
}

/** Drivers use their LTO license; passengers may use any of these (KycVerificationService). */
export type IdType = 'LTO_DRIVERS_LICENSE' | 'PHILSYS_NATIONAL_ID' | 'PASSPORT' | 'UMID' | 'POSTAL_ID';

export interface KycResult {
  status: 'VERIFIED' | 'REJECTED' | 'NOT_SUBMITTED';
  liveness_score?: number;
  reasons?: string[];
  /** GET /kyc/status also returns these. */
  id_type?: IdType;
  kyc_tier?: string | null;
  submitted_at?: string;
}

export const onboardingApi = {
  progress: () => apiClient.get<OnboardingProgress>('/driver/onboarding').then((r) => r.data),
  todas: () => apiClient.get<{ id: string; name: string; code: string; lgu_municipality: string }[]>('/driver/todas').then((r) => r.data),
  saveProfile: (body: {
    first_name: string;
    middle_name?: string;
    last_name: string;
    email?: string;
    license_number: string;
    license_expiration_date: string;
    toda_id: string;
    requested_body_number: string;
  }) => apiClient.post<OnboardingProgress>('/driver/profile', body).then((r) => r.data),
  uploadDocument: async (type: DocumentType, photo: PhotoSource, expirationDate?: string) => {
    const form = new FormData();
    form.append('document_type', type);
    form.append('file', (await photoPart(photo, type.toLowerCase())) as any);
    if (expirationDate) form.append('expiration_date', expirationDate);
    return apiClient.post('/driver/documents', form, multipart).then((r) => r.data);
  },
  saveVehicle: (body: {
    plate_number: string;
    mtop_number: string;
    mtop_expiration_date: string;
    make_model?: string;
    chassis_number: string;
    engine_number: string;
  }) => apiClient.post('/driver/vehicle', body).then((r) => r.data),
  submit: () => apiClient.post<OnboardingProgress & { message: string }>('/driver/submit').then((r) => r.data),
  kycStatus: () => apiClient.get<KycResult>('/kyc/status').then((r) => r.data),
  /** Selfie liveness + license photo check (Task 2.4). Rejections come back as 422 with reasons. */
  verifyIdentity: async (selfie: PhotoSource, idImage: PhotoSource, idType: IdType = 'LTO_DRIVERS_LICENSE') => {
    const form = new FormData();
    form.append('selfie', (await photoPart(selfie, 'selfie')) as any);
    form.append('id_image', (await photoPart(idImage, 'id')) as any);
    form.append('id_type', idType);
    return apiClient.post<KycResult & { message: string }>('/kyc/verify', form, multipart).then((r) => r.data);
  },
};

// --- Passenger ------------------------------------------------------------------------

/** Where the passenger is booking from; the backend refuses mock GPS and poor accuracy. */
export interface BookerFix {
  booker_latitude: number;
  booker_longitude: number;
  gps_accuracy_meters: number;
  is_mock_gps: boolean;
}

export interface BookingRequest extends BookerFix {
  trip_type: TripType;
  pickup_latitude: number;
  pickup_longitude: number;
  dropoff_latitude: number;
  dropoff_longitude: number;
  pickup_address?: string;
  dropoff_address?: string;
  payment_method: PaymentMethod;
  has_baggage?: boolean;
  /** Phase 46.3: how many will ride, up to FareEstimate.max_passengers; a group needs IRIDE. */
  passenger_count?: number;
  /** Phase 27: help needed; a wheelchair needs IRIDE. */
  assistance?: AssistanceNeed[];
  /** A landmark or instruction for the driver, up to 200 characters. */
  pickup_note?: string;
  /** Phase 23: one reward per ride, points or a voucher. */
  use_points?: boolean;
  voucher_id?: string;
  /** Phase 24: makes this a pabili or padala (always a solo trip). */
  errand?: ErrandRequest;
}

/** ₱ or % off one ride, from a promo code or a referral (Phase 23). */
export interface RewardVoucher {
  id: string;
  source: 'REFERRAL' | 'PROMO' | 'ACHIEVEMENT';
  label: string;
  amount_off: number | null;
  percent_off: number | null;
  max_off: number | null;
  min_fare: number | null;
  /** Only for rides with this TODA, when set. */
  toda_id: string | null;
  description: string;
  expires_at: string;
}

/** GET /passenger/rewards */
export interface PassengerRewards {
  points: {
    balance: number;
    per_ride: number;
    per_block: number;
    block_pesos: number;
    /** Pesos off the balance is worth now. */
    worth: number;
    /** Months until points expire; 0: never (Phase 38.5). */
    expiry_months?: number;
    /** Points expiring within 30 days, and when. */
    expiring?: { points: number; on: string } | null;
    history: { points: number; reason: 'EARN' | 'REDEEM' | 'REFUND' | 'ADJUST' | 'EXPIRE' | 'ACHIEVEMENT'; note: string | null; created_at: string }[];
  };
  vouchers: RewardVoucher[];
  referral: { code: string; reward_pesos: number; share_message: string; can_enter_code: boolean; entered: boolean; invited: number; rewarded: number };
}

/** The discount a voucher gives on a fare, or null when the fare is below its minimum (same rule as the server). */
export function voucherDiscount(v: RewardVoucher, total: number): number | null {
  if (v.min_fare != null && total < v.min_fare) return null;
  let off = v.amount_off != null ? v.amount_off : Math.round(total * (v.percent_off ?? 0)) / 100;
  if (v.max_off != null) off = Math.min(off, v.max_off);
  return Math.round(Math.min(off, total) * 100) / 100;
}

/** The discount points give on a fare: whole blocks, up to the fare. */
export function pointsDiscount(p: PassengerRewards['points'], total: number): number {
  if (p.per_block <= 0 || p.block_pesos <= 0) return 0;
  return Math.min(Math.floor(p.balance / p.per_block), Math.floor(total / p.block_pesos)) * p.block_pesos;
}

export interface UpgradeOption {
  action: 'COMPLETE_TIER_2_KYC' | 'SWITCH_TO_DIGITAL_PREPAYMENT';
  label: string;
  payment_methods?: PaymentMethod[];
}

export interface UpgradeTrigger {
  trigger: string;
  detail: string;
}

/** POST /passenger/fare-estimate: prices before booking (Task 9.3). */
export { type TownNotOpen, townNotOpen } from './townNotOpen';

export interface FareEstimate {
  toda: { id: string; name: string };
  terminal: { id: string; name: string; distance_meters: number; at_terminal: boolean };
  distance_meters: number;
  /** Phase 36.4: about how long the ride takes, from the town's past rides at this hour. */
  trip_minutes?: number;
  options: Record<'IRIDE' | 'WERIDE', { trip_type: TripType; available: boolean; quote: FareQuote | null; note: string }>;
  /** Phase 46.3: the most people one tricycle carries here. Older servers do not send it. */
  max_passengers?: number;
  peak: { active: boolean; multiplier: number };
  /** Phase 33.3: GCash and Maya are offered only when the server has a payment gateway. */
  online_payment?: { available: boolean; methods: PaymentMethod[] };
  /** Phase 45.5: whether Pitaka can pay, and what it can spend now. */
  pitaka?: { available: boolean; balance?: number; is_frozen?: boolean };
  /** Phase 24: the fee added to an iRide for each errand, and the most a pabili can spend. */
  errands?: { fees: Record<ErrandKind, number>; max_budget: number };
  payment: {
    method: PaymentMethod;
    kyc_tier: string;
    upgrade_required: boolean;
    origin_risk_score: number;
    triggers: UpgradeTrigger[];
    options: UpgradeOption[];
  };
}

/** Phase 33.3: how a GCash / Maya ride is paid. Paid when a driver accepts; refunded if not taken. */
export interface RidePayment {
  method: PaymentMethod;
  amount: number;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  checkout_status: string | null;
  refunded_amount: number;
}

/** A 422 from booking when Tier 2 KYC or GCash/Maya pre-payment is needed. */
export interface PaymentUpgradeRequired {
  message: string;
  reason: 'PAYMENT_UPGRADE_REQUIRED';
  origin_risk_score: number;
  triggers: UpgradeTrigger[];
  options: UpgradeOption[];
}

export interface Place extends LatLng {
  address: string | null;
}

export interface PassengerBooking {
  id: string;
  pickup: Place;
  dropoff: Place;
  /** Public live view of this ride, for "Share live trip". */
  share_url: string;
  /** The passenger's 1-5 star rating once given. */
  rating: number | null;
  status: 'PENDING' | 'ACCEPTED' | 'BOARDED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  trip_type: TripType;
  trip_id: string | null;
  has_baggage: boolean;
  /** Phase 46.3: how many will ride; null when the passenger was not asked. */
  passenger_count?: number | null;
  assistance?: AssistanceNeed[];
  pickup_note: string | null;
  boarding_pin: string;
  share_token: string;
  calculated_fare: number;
  discount_type: string | null;
  discount_amount_applied: number;
  /** Phase 23: taken off by points or a voucher; calculated_fare is after it. */
  reward_discount?: number;
  reward_points?: number;
  /** Phase 24: set for a pabili or padala; calculated_fare includes errand.errand_fee. */
  errand?: Errand | null;
  origin_risk_score: number | null;
  created_at: string;
}

/** What the passenger app shows while a driver is found (DispatchService::dispatchSummary). */
export interface DispatchSummary {
  mode: 'SEARCHING' | 'OFFER_SENT' | 'JOINED_TRIP';
  trip_id: string | null;
  driver: { full_name: string | null; plate_number: string | null } | null;
  offer_expires_in: number | null;
  passengers_on_trip: number | null;
  /** Phase 36.3: no offer yet because the ride waits for a driver tagged for a wheelchair. */
  waiting_for_help?: boolean;
}

/** One pickup or drop-off on the trip; other passengers' stops have no location. */
export interface TripStop {
  kind: 'PICKUP' | 'DROPOFF';
  mine: boolean;
  done: boolean;
  at: string | null;
  location: Place | null;
}

/** The trip as the passenger sees it (PassengerTripView). */
export interface PassengerTrip {
  id: string;
  status: 'ASSIGNED' | 'DRIVER_ARRIVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  driver: {
    first_name: string | null;
    body_number: string | null;
    plate_number: string | null;
    make_model: string | null;
    rating_avg: number | null;
    total_trips: number | null;
  };
  driver_location: (LatLng & { recorded_at: string | null }) | null;
  /** The 5-minute pickup wait once the driver has arrived. */
  wait: { seconds: number; arrived_at: string; ends_at: string } | null;
  /** Phase 36.4: about how many minutes to the pickup (before boarding) or the drop-off (on board). */
  eta?: { kind: 'PICKUP' | 'DROPOFF'; minutes: number } | null;
  stops: TripStop[];
}

/** DriverLocationUpdated on private-trip.{tripId}. */
export interface DriverLocationEvent extends LatLng {
  trip_id: string;
  speed_kmh: number | null;
  heading: number | null;
  recorded_at: string;
}

export interface SosResult {
  message: string;
  incident_id: string;
  status: string;
  trip_id: string | null;
  tracking_url: string | null;
  contacts_notified: number;
  repeated: boolean;
}

/** GET /qr/{hash} for a destination poster. */
export interface QrResolution {
  qr_type: 'DESTINATION_LANDMARK' | 'TERMINAL_CHECKIN';
  landmark_name: string;
  destination: LatLng;
  toda: { id: string; name: string; code: string } | null;
  fixed_fare: number | null;
  fare_estimates?: Record<'IRIDE' | 'WERIDE', FareQuote | null> | null;
}

/** The 64-character hash in a scanned poster link (…/api/v1/qr/{hash}), or a pasted hash. */
export function qrHashFrom(text: string): string | null {
  const m = /(?:^|\/qr\/)([a-fA-F0-9]{64})(?:[/?#]|$)/.exec(text.trim());
  return m ? m[1].toLowerCase() : null;
}

/** One row of GET /passenger/bookings (ride history). No boarding PIN. */
export interface RideHistoryItem {
  id: string;
  status: PassengerBooking['status'];
  trip_type: TripType;
  pickup: Place;
  dropoff: Place;
  fare: number;
  discount_amount_applied: number;
  rating: number | null;
  driver: { first_name: string | null; plate_number: string | null } | null;
  created_at: string;
  dropped_off_at: string | null;
  /** Set when iPasada refunded this ride's fare (approved in the portal). */
  refund?: { amount: number; refunded_at: string | null } | null;
  /** Phase 38.2: a pabili's item cost and its item refund. */
  errand?: { kind: ErrandKind; items: string; item_cost: number | null; item_refund: ItemRefund | null; can_ask_refund: boolean } | null;
}

/** A badge and the user's progress on it (Phase 42). Name, description and reward are ready to show. */
export interface Achievement {
  id: string;
  name: string;
  icon: string;
  description: string;
  progress: number;
  target: number;
  earned_at: string | null;
  /** Earned and not shown to the user yet. */
  is_new: boolean;
  reward: string | null;
  /** PENDING: paid next month, when there is budget again. Null until earned. */
  reward_status: 'NONE' | 'PENDING' | 'PAID' | null;
}

const BADGE_ICONS = {
  star: 'star',
  flag: 'flag',
  heart: 'heart',
  medal: 'medal',
  calendar: 'calendar',
  bag: 'bag-handle',
  people: 'people',
  road: 'navigate',
  trophy: 'trophy',
  shield: 'shield-checkmark',
} as const;

/** The Ionicons name for a badge; a star for one this app version doesn't know. */
export const badgeIcon = (key: string) => (Object.hasOwn(BADGE_ICONS, key) ? BADGE_ICONS[key as keyof typeof BADGE_ICONS] : BADGE_ICONS.star);

export const achievementsApi = {
  get: () => apiClient.get<{ enabled: boolean; earned: number; badges: Achievement[] }>('/me/achievements').then((r) => r.data),
  markSeen: () => apiClient.post('/me/achievements/seen').then(() => undefined),
};

/** One line of Pitaka history. Positive amounts are money in. */
export interface PitakaEntry {
  id: string;
  type: 'TOP_UP' | 'RIDE_FARE' | 'REFUND' | 'CREDIT' | 'DEBIT' | 'FORFEIT';
  amount: number;
  balance_after: number;
  description: string;
  booking_id: string | null;
  created_at: string;
}

/** Phase 45: the passenger's wallet. It pays for iPasada rides only and can't be cashed out. */
export interface Pitaka {
  enabled: boolean;
  balance: number;
  /** Set aside for rides booked but not finished. */
  held: number;
  available: number;
  is_frozen: boolean;
  topup: { enabled: boolean; amounts: number[]; methods: ('GCASH' | 'MAYA')[]; max_balance: number; daily_limit: number };
  entries: PitakaEntry[];
}

type PitakaTopup = { id: string; amount: number | string; method: 'GCASH' | 'MAYA'; status: 'PENDING' | 'PAID' | 'FAILED' };

export const pitakaApi = {
  get: () => apiClient.get<Pitaka>('/passenger/pitaka').then((r) => r.data),
  /** Only call after showing that the money can't be cashed out: no_cash_out records that they agreed. */
  topUp: (amount: number, method: 'GCASH' | 'MAYA') =>
    apiClient.post<{ message: string; topup: PitakaTopup; checkout_url: string | null }>('/passenger/pitaka/topup', { amount, method, no_cash_out: true }).then((r) => r.data),
  topUpStatus: (id: string) => apiClient.get<{ topup: PitakaTopup }>(`/passenger/pitaka/topups/${id}`).then((r) => r.data.topup),
};

/** One weekly cash payout (Phase 45.8). READY: at the TODA or on its way there; PAID: the TODA says it paid. */
export interface DriverPayout {
  id: string;
  status: 'READY' | 'HELD' | 'PAID' | 'CONFIRMED' | 'DISPUTED';
  amount: number;
  fares: number;
  carried: number;
  period_from: string;
  period_to: string;
  /** The TODA has the cash. */
  at_toda: boolean;
  paid_at: string | null;
  dispute_note: string | null;
}

export const payoutsApi = {
  get: () => apiClient.get<{ enabled: boolean; next: { amount: number; date: string }; payouts: DriverPayout[] }>('/driver/payouts').then((r) => r.data),
  confirm: (id: string) => apiClient.post<{ status: string }>(`/driver/payouts/${id}/confirm`).then((r) => r.data),
  dispute: (id: string, note: string) => apiClient.post<{ status: string }>(`/driver/payouts/${id}/dispute`, { note }).then((r) => r.data),
};

export const rewardsApi = {
  get: () => apiClient.get<PassengerRewards>('/passenger/rewards').then((r) => r.data),
  addPromo: (code: string) => apiClient.post<{ message: string; voucher: RewardVoucher }>('/passenger/rewards/promo', { code }).then((r) => r.data),
  enterReferral: (code: string) => apiClient.post<{ message: string }>('/passenger/rewards/referral', { code }).then((r) => r.data),
};

export const passengerApi = {
  /** Ride history, newest first. */
  history: (page = 1) =>
    apiClient
      .get<{ data: RideHistoryItem[]; meta: { current_page: number; last_page: number; total: number } }>('/passenger/bookings', { params: { page } })
      .then((r) => r.data),
  /** Phase 35.2: tell me when this town opens (push and SMS), or stop waiting. */
  waitForTown: (town: string) => apiClient.post<{ waiting: true; town: string }>('/passenger/town-waitlist', { town }).then((r) => r.data),
  stopWaitingForTown: (town: string) => apiClient.delete<{ waiting: false }>('/passenger/town-waitlist', { data: { town } }).then((r) => r.data),
  fareEstimate: (
    body: Omit<BookingRequest, 'trip_type' | 'payment_method' | 'has_baggage' | 'pickup_note' | 'errand'> & { payment_method?: PaymentMethod; errand_kind?: ErrandKind },
  ) =>
    apiClient.post<FareEstimate>('/passenger/fare-estimate', body).then((r) => r.data),
  /**
   * Pass the same idempotencyKey when retrying the same booking (for example after a
   * timeout), so the backend returns the first booking instead of creating a second.
   */
  createBooking: (body: BookingRequest, idempotencyKey: string = newIdempotencyKey()) =>
    apiClient
      .post<{ message: string; booking: PassengerBooking; fare: FareQuote | null; dispatch: DispatchSummary }>('/passenger/bookings', body, {
        headers: { 'Idempotency-Key': idempotencyKey },
      })
      .then((r) => r.data),
  booking: (id: string) =>
    apiClient
      .get<{ booking: PassengerBooking; dispatch: DispatchSummary; trip: PassengerTrip | null; safety?: BookingSafety; payment?: RidePayment | null }>(`/passenger/bookings/${id}`)
      .then((r) => r.data),
  /** Phase 33.3: the GCash / Maya checkout link for an accepted ride (null when nothing is due). */
  payment: (id: string) =>
    apiClient.get<{ payment: RidePayment | null; checkout_url: string | null }>(`/passenger/bookings/${id}/payment`).then((r) => r.data),
  /** Free while still looking for a driver; 409 BOOKING_ALREADY_TAKEN once a driver accepted. */
  cancel: (id: string) => apiClient.post<{ message: string; booking: PassengerBooking }>(`/passenger/bookings/${id}/cancel`).then((r) => r.data),
  rate: (id: string, rating: number, feedback?: string) =>
    apiClient.post<{ message: string; rating: number }>(`/passenger/bookings/${id}/rating`, { rating, feedback: feedback || undefined }).then((r) => r.data),
  resolveQr: (hash: string, from?: LatLng) => apiClient.get<QrResolution>(`/qr/${hash}`, { params: from }).then((r) => r.data),
  /** Phase 38.2: ask for a pabili's item cost back, within 3 days of the delivery. */
  askItemRefund: (id: string, body: { reason: ItemRefundReason; amount?: number; note: string }) =>
    apiClient.post<{ message: string; item_refund: ItemRefund }>(`/passenger/bookings/${id}/item-refund`, body).then((r) => r.data),
};

export type PlaceLabel = 'HOME' | 'WORK' | 'OTHER';
export interface SavedPlace extends LatLng {
  id: string;
  label: PlaceLabel;
  name: string;
}
export interface RecentPlace extends LatLng {
  name: string | null;
  used_at: string;
}

/** "Where to?" shortcuts: saved places (one Home, one Work, up to 8 others) and recent drop-offs. */
export const placesApi = {
  list: () => apiClient.get<{ saved: SavedPlace[]; recent: RecentPlace[] }>('/passenger/places').then((r) => r.data),
  save: (body: { label: PlaceLabel; name: string } & LatLng) => apiClient.post<SavedPlace>('/passenger/places', body).then((r) => r.data),
  remove: (id: string) => apiClient.delete(`/passenger/places/${id}`).then((r) => r.data),
};

// --- Safety ---------------------------------------------------------------------------

export const safetyApi = {
  sos: (at: LatLng, tripId?: string) => apiClient.post<SosResult>('/sos', { ...at, trip_id: tripId }).then((r) => r.data),
  /** The in-trip SOS slider (Task 9.4). */
  tripSos: (tripId: string, at: LatLng) => apiClient.post<SosResult>(`/trips/${tripId}/sos`, at).then((r) => r.data),
  /** Answer "Is everything OK?". HELP raises an SOS at once. */
  answerRideCheck: (checkId: string, answer: 'OK' | 'HELP', at?: LatLng | null) =>
    apiClient.post<{ message: string; ride_check: RideCheck }>(`/ride-checks/${checkId}/answer`, { answer, ...(at ?? {}) }).then((r) => r.data),
  /** The chat between a passenger and their driver; opening it marks the other side's messages read. */
  messages: (bookingId: string) =>
    apiClient.get<{ can_send: boolean; can_call?: boolean; data: TripChatMessage[] }>(`/bookings/${bookingId}/messages`).then((r) => r.data),
  /** Phase 39.5: a masked call; the server rings this phone, then connects the other side. */
  call: (bookingId: string) => apiClient.post<{ message: string }>(`/bookings/${bookingId}/call`).then((r) => r.data),
  sendMessage: (bookingId: string, body: string) => apiClient.post<{ message: TripChatMessage }>(`/bookings/${bookingId}/messages`, { body }).then((r) => r.data.message),
};

// --- In-app updates (Task 9.7) -----------------------------------------------------------

export type AppName = 'customer' | 'rider';

/** Phase 41.5: where an app is installed from; each asks only about its own releases. */
export type UpdateChannel = 'apk' | 'play' | 'app_store';

export interface VersionCheck {
  app: AppName;
  installed_version_code: number;
  update_available: boolean;
  /** The app must lock until this is installed (a critical security or compliance fix). */
  force_update: boolean;
  /** Missing from servers older than Phase 41.5, which only know APK releases. */
  channel?: UpdateChannel;
  latest: {
    version_name: string;
    version_code: number;
    /** Null for store releases: a store build must never be sent to an APK. */
    apk_download_url: string | null;
    /** The APK, or the store page for Google Play and App Store releases (Phase 41.5). */
    download_url?: string | null;
    release_notes: string | null;
    published_at: string | null;
  } | null;
}

/** A seasonal look and its dates (Phase 44). The first in the list that includes today is shown. */
export interface AppSeason {
  id: string;
  /** Which pictures to use. One this app version doesn't know shows colors only. */
  look: string;
  /** First and last day (YYYY-MM-DD), Philippine time. */
  starts_on: string;
  ends_on: string;
  greeting: string;
  greeting_fil: string | null;
  message: string | null;
  message_fil: string | null;
  banner_color: string;
  text_color: string;
  accent_light: string;
  accent_dark: string;
}

export const seasonApi = {
  /** Seasons for now and the coming weeks, with this town's fiesta. */
  get: (town: string | null) =>
    apiClient.get<{ seasons: AppSeason[] }>('/app/season', { params: town ? { town } : undefined }).then((r) => r.data.seasons),
};

export const appUpdateApi = {
  /** No sign-in needed, so a signed-out app can still be told to update. */
  versionCheck: (app: AppName, versionCode: number, channel: UpdateChannel = 'apk') =>
    apiClient.get<VersionCheck>('/app/version-check', { params: { app, version_code: versionCode, channel }, timeout: 10000 }).then((r) => r.data),
};

// --- Content edited in the portal (Help center, Terms, Privacy Policy) ----------------------

export interface HelpFaq {
  id: string;
  q: string;
  a: string;
}

/** A published legal document; the same shape as the bundled LegalDocument, plus what changed. */
export interface PublishedLegalDocument {
  id: 'terms' | 'privacy';
  title: string;
  version: string;
  effective: string;
  intro: string;
  sections: { heading: string; body: string[] }[];
  requires_reaccept: boolean;
  change_summary: string | null;
}

export const contentApi = {
  faqs: (app: 'passenger' | 'driver') => apiClient.get<{ faqs: HelpFaq[] }>('/content/faqs', { params: { app } }).then((r) => r.data.faqs),
  legal: (doc: 'terms' | 'privacy') => apiClient.get<{ document: PublishedLegalDocument }>(`/content/legal/${doc}`).then((r) => r.data.document),
  /** Documents changed since this person last accepted them. */
  pendingConsents: () => apiClient.get<{ pending: PublishedLegalDocument[] }>('/me/consents/pending').then((r) => r.data.pending),
  acceptConsents: (docs: ('terms' | 'privacy')[]) =>
    apiClient.post<{ pending: PublishedLegalDocument[] }>('/me/consents/accept', { docs }).then((r) => r.data.pending),
};
