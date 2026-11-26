/**
 * Typed calls to the iTrike Laravel API (/api/v1). Screens use these instead of raw URLs,
 * so a changed endpoint is fixed in one place. Shapes mirror the backend responses.
 */
import { apiClient, newIdempotencyKey } from '../services/apiClient';
import type { AuthUser } from '../types';

// --- Shared shapes --------------------------------------------------------------------

export type TripType = 'IRIDE' | 'WERIDE' | 'WERIDE_SHARED';
export type PaymentMethod = 'CASH' | 'GCASH' | 'MAYA' | 'WALLET_CREDIT';
export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface Me extends AuthUser {
  driver_profile?: { driver_code: string | null; verification_status: string; rating_avg: string; total_trips: number } | null;
  toda_membership?: { toda_id: string; toda_name: string | null; toda_code: string | null; body_number: string } | null;
  active_vehicle?: { id: string; plate_number: string; make_model: string | null } | null;
  passenger_profile?: { kyc_tier: string; discount_type: string; is_suspended: boolean } | null;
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

export const accountApi = {
  me: () => apiClient.get<Me>('/auth/me').then((r) => r.data),
  emergencyContacts: () => apiClient.get<{ id: string; contact_name: string; contact_phone: string }[]>('/me/emergency-contacts').then((r) => r.data),
  addEmergencyContact: (contact_name: string, contact_phone: string) =>
    apiClient.post('/me/emergency-contacts', { contact_name, contact_phone }).then((r) => r.data),
  removeEmergencyContact: (id: string) => apiClient.delete(`/me/emergency-contacts/${id}`),
};

// --- Driver ---------------------------------------------------------------------------

export interface QueueStatus {
  in_queue: boolean;
  status?: 'WAITING' | 'OFFERED';
  position?: number;
  drivers_ahead?: number;
  estimated_wait_minutes?: number;
  terminal?: { id: string; name: string; drivers_in_line: number; allowed_distance_meters: number; your_distance_meters: number | null };
}

export interface Wallet {
  balance: number;
  is_locked: boolean;
  message: string | null;
  transactions: { id: string; amount: string; type: string; description: string | null; created_at: string }[];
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

export const driverApi = {
  wallet: () => apiClient.get<Wallet>('/driver/wallet').then((r) => r.data),
  queueStatus: () => apiClient.get<QueueStatus>('/driver/queue/status').then((r) => r.data),
  trips: (page = 1) =>
    apiClient.get<{ data: DriverTripSummary[]; meta: { total: number; last_page: number } }>('/driver/trips', { params: { page } }).then((r) => r.data),
  acceptOffer: (offerId: string) => apiClient.post(`/driver/offers/${offerId}/accept`).then((r) => r.data),
  declineOffer: (offerId: string) => apiClient.post(`/driver/offers/${offerId}/decline`).then((r) => r.data),
  sendLocation: (fix: LatLng & { speed_kmh?: number | null; heading?: number | null; is_mock_gps: boolean }) =>
    apiClient.post('/driver/location', fix).then((r) => r.data),
};

// --- Passenger ------------------------------------------------------------------------

export interface BookingRequest {
  trip_type: TripType;
  pickup_latitude: number;
  pickup_longitude: number;
  dropoff_latitude: number;
  dropoff_longitude: number;
  pickup_address?: string;
  dropoff_address?: string;
  payment_method: PaymentMethod;
  booker_latitude: number;
  booker_longitude: number;
  gps_accuracy_meters: number;
  is_mock_gps: boolean;
}

export const passengerApi = {
  /**
   * Pass the same idempotencyKey when retrying the same booking (for example after a
   * timeout), so the backend returns the first booking instead of creating a second.
   */
  createBooking: (body: BookingRequest, idempotencyKey: string = newIdempotencyKey()) =>
    apiClient.post('/passenger/bookings', body, { headers: { 'Idempotency-Key': idempotencyKey } }).then((r) => r.data),
  booking: (id: string) => apiClient.get(`/passenger/bookings/${id}`).then((r) => r.data),
  resolveQr: (hash: string, from?: LatLng) => apiClient.get(`/qr/${hash}`, { params: from }).then((r) => r.data),
};

// --- Safety ---------------------------------------------------------------------------

export const safetyApi = {
  sos: (at: LatLng, tripId?: string) => apiClient.post('/sos', { ...at, trip_id: tripId }).then((r) => r.data),
};
