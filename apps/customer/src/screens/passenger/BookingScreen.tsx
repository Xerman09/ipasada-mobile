import { authErrorMessage, ErrorBox, LiveBadge, passengerApi, PrimaryButton, useAuthStore, useChannel } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { AdCard } from '../../ads/AdCard';
import { ConfirmSheet } from '../../components/account/AccountUI';
import { BoardingPinCard } from '../../components/BoardingPinCard';
import { ErrandStatusCard } from '../../components/ErrandStatusCard';
import { RatingModal } from '../../components/RatingModal';
import { ActiveTripScreen } from './ActiveTripScreen';

const LIVE_STATUSES = ['PENDING', 'ACCEPTED', 'BOARDED'];

/**
 * After booking: finding a driver (with the boarding PIN), then the live trip
 * (ActiveTripScreen), then the trip summary and rating. Updates come over Reverb
 * (BookingDispatchUpdated, TripStatusChanged), with polling as a fallback.
 */
export function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const queryClient = useQueryClient();
  // Opens by itself once the ride is completed and not yet rated; "Skip" closes it.
  const [ratingOpen, setRatingOpen] = useState(true);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const cancel = useMutation({
    mutationFn: () => passengerApi.cancel(id),
    onSuccess: () => {
      setConfirmCancel(false);
      queryClient.invalidateQueries({ queryKey: ['booking', id] });
      queryClient.invalidateQueries({ queryKey: ['ride-history'] });
    },
    onError: (e) => {
      setConfirmCancel(false);
      setCancelError(authErrorMessage(e));
      queryClient.invalidateQueries({ queryKey: ['booking', id] });
    },
  });

  const query = useQuery({
    queryKey: ['booking', id],
    queryFn: () => passengerApi.booking(id),
    refetchInterval: (q) => (LIVE_STATUSES.includes(q.state.data?.booking.status ?? 'PENDING') ? 5000 : false),
  });

  useChannel<{ booking_id: string }>(`App.Models.User.${user.id}`, 'BookingDispatchUpdated', (e) => {
    if (e.booking_id === id) queryClient.invalidateQueries({ queryKey: ['booking', id] });
  });

  if (query.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  if (!query.data) {
    return (
      <View className="flex-1 gap-4 bg-brand-canvas p-5">
        <ErrorBox message={authErrorMessage(query.error)} />
        <PrimaryButton label="Try again" onPress={() => query.refetch()} />
      </View>
    );
  }

  const { booking, dispatch, trip } = query.data;
  if (trip && (booking.status === 'ACCEPTED' || booking.status === 'BOARDED')) {
    return <ActiveTripScreen booking={booking} trip={trip} safety={query.data.safety} />;
  }

  const driver = dispatch.driver;
  const ride = booking.errand ? (booking.errand.kind === 'PABILI' ? 'Pabili' : 'Padala') : booking.trip_type === 'IRIDE' ? 'iRide' : 'weRide';

  let title: string;
  let body: string;
  if (booking.status === 'CANCELLED') {
    title = cancel.isSuccess ? 'Booking cancelled' : 'This booking was cancelled';
    body = cancel.isSuccess
      ? 'You were not charged. Book again whenever you are ready.'
      : 'No driver took it, or you cancelled it. You were not charged.';
  } else if (booking.status === 'BOARDED') {
    title = 'You are on your way';
    body = 'Enjoy the ride. The live trip view is coming next.';
  } else if (booking.status === 'COMPLETED') {
    title = 'Trip completed';
    body = 'Thanks for riding with iPasada.';
  } else if (driver) {
    title = `${driver.full_name?.split(' ')[0] ?? 'Your driver'} is coming`;
    body = `Tricycle ${driver.plate_number ?? ''}${dispatch.passengers_on_trip && dispatch.passengers_on_trip > 1 ? ` · ${dispatch.passengers_on_trip} passengers on this ride` : ''}`.trim();
  } else {
    title = 'Finding your tricycle';
    body = dispatch.mode === 'OFFER_SENT' ? 'A driver at the terminal is looking at your ride now.' : 'Asking the drivers in line at the nearest terminal.';
  }

  const searching = booking.status === 'PENDING' && !driver;
  const showPin = booking.status === 'PENDING' || booking.status === 'ACCEPTED';

  return (
    <ScrollView className="flex-1 bg-brand-canvas" contentContainerClassName="gap-4 p-5">
      <View className="flex-row justify-end">
        <LiveBadge />
      </View>
      <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4" accessibilityLiveRegion="polite">
        <View className="flex-row items-center gap-3">
          {searching && <ActivityIndicator color="#F59E0B" />}
          <Text className="flex-1 text-xl font-semibold text-brand-navy">{title}</Text>
        </View>
        <Text className="text-sm text-slate-600">{body}</Text>
      </View>

      {/* Phase 24: an errand has no boarding PIN; the driver takes photos instead. */}
      {booking.errand ? <ErrandStatusCard errand={booking.errand} /> : showPin && <BoardingPinCard pin={booking.boarding_pin} />}

      {searching && <AdCard placement="SEARCHING" />}

      {searching && (
        <Pressable
          onPress={() => {
            setCancelError(null);
            setConfirmCancel(true);
          }}
          accessibilityRole="button"
          className="items-center rounded-xl border border-slate-300 py-3 active:bg-slate-100"
        >
          <Text className="text-base font-semibold text-brand-crimson">Cancel booking</Text>
        </Pressable>
      )}
      {cancelError && <Text className="text-center text-sm text-brand-crimson">{cancelError}</Text>}

      <View className="gap-1.5 rounded-2xl border border-slate-200 bg-white p-4">
        <View className="flex-row justify-between">
          <Text className="text-sm text-slate-600">{ride} fare</Text>
          <Text className="text-sm font-semibold text-brand-navy">₱{booking.calculated_fare.toFixed(2)}</Text>
        </View>
        {booking.discount_amount_applied > 0 && (
          <Text className="text-xs text-brand-emerald">
            Includes your {booking.discount_type} discount of ₱{booking.discount_amount_applied.toFixed(2)}
          </Text>
        )}
        {booking.has_baggage && <Text className="text-xs text-slate-500">You declared bags that need space.</Text>}
        {booking.errand && booking.errand.errand_fee > 0 && (
          <Text className="text-xs text-slate-500">Includes the ₱{booking.errand.errand_fee.toFixed(2)} errand fee.</Text>
        )}
      </View>

      {booking.status === 'COMPLETED' &&
        (booking.rating ? (
          <Text className="text-center text-sm text-slate-600">
            You rated this ride {'★'.repeat(booking.rating)}
            {'☆'.repeat(5 - booking.rating)}. Thank you!
          </Text>
        ) : (
          <PrimaryButton label="Rate your driver" onPress={() => setRatingOpen(true)} />
        ))}

      {booking.status === 'COMPLETED' && (!!booking.rating || !ratingOpen) && <AdCard placement="TRIP_DONE" />}

      {(booking.status === 'CANCELLED' || booking.status === 'COMPLETED') && (
        <Pressable onPress={() => router.dismissTo('/')} accessibilityRole="button" className="items-center rounded-xl border border-slate-300 py-3">
          <Text className="text-base font-semibold text-brand-navy">Back to the map</Text>
        </Pressable>
      )}

      <ConfirmSheet
        visible={confirmCancel}
        title="Cancel this booking?"
        body="It’s free while we’re still looking for a tricycle. Once a driver accepts, you can no longer cancel here."
        confirmLabel="Cancel booking"
        cancelLabel="Keep looking"
        destructive
        busy={cancel.isPending}
        onConfirm={() => cancel.mutate()}
        onCancel={() => setConfirmCancel(false)}
      />

      {booking.status === 'COMPLETED' && !booking.rating && (
        <RatingModal bookingId={booking.id} driverName={trip?.driver.first_name ?? null} visible={ratingOpen} onClose={() => setRatingOpen(false)} />
      )}
    </ScrollView>
  );
}
