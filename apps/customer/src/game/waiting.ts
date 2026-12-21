import type { DispatchSummary, PassengerBooking, PassengerTrip } from '@itrike/shared';
import * as Haptics from 'expo-haptics';

type Ride = { booking: Pick<PassengerBooking, 'status'>; dispatch: Pick<DispatchSummary, 'driver'>; trip?: PassengerTrip | null };

/** Whether this ride is still looking for a driver: the only time the game may cover its screen. */
export function isSearching(ride: Ride | undefined): boolean {
  return !!ride && ride.booking.status === 'PENDING' && !ride.dispatch.driver;
}

/** A short buzz when the game closes because the ride moved on, so a player looks up. */
export function buzzRideFound() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}
