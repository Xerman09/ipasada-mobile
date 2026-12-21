import Ionicons from '@expo/vector-icons/Ionicons';
import {
  authErrorMessage,
  type BookingSafety,
  type DriverLocationEvent,
  ErrorBox,
  type LatLng,
  LiveBadge,
  type PassengerBooking,
  RideCheckBanner,
  type PassengerTrip,
  type RidePayment,
  safetyApi,
  type SosResult,
  SosSlider,
  TripChatSheet,
  type TripStop,
  useAuthStore,
  useChannel,
  useSeasonArt,
} from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';

import { BoardingPinCard } from '../../components/BoardingPinCard';
import { ErrandStatusCard } from '../../components/ErrandStatusCard';
import { RidePaymentCard } from '../../components/RidePaymentCard';
import { MapCanvas } from '../../components/map/MapCanvas';
import { ShareTripButton } from '../../components/ShareTripButton';
import { useT } from '../../i18n';

/** Ticks once a second while mounted. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** Best available position for an SOS: the phone's GPS, else where the tricycle was last seen. */
async function whereAmI(fallback: LatLng): Promise<LatLng> {
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 });
    if (last) return last.coords;
    const fresh = await Promise.race([Location.getCurrentPositionAsync({}), new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
    if (fresh) return fresh.coords;
  } catch {
    // no permission or no fix: use the fallback
  }
  return fallback;
}

function StopList({ stops }: { stops: TripStop[] }) {
  const t = useT();
  return (
    <View className="gap-2 rounded-2xl border border-line bg-surface p-4">
      <Text className="text-sm font-semibold text-ink">{t('trip.stops')}</Text>
      {stops.map((s, i) => {
        const label = `${s.kind === 'PICKUP' ? t('trip.stop.pickup') : t('trip.stop.dropoff')} · ${s.mine ? t('trip.stop.you') : t('trip.stop.other')}`;
        const next = !s.done && stops.slice(0, i).every((p) => p.done);
        return (
          <View key={i} className="flex-row items-center gap-3" accessible accessibilityLabel={`${label}, ${s.done ? t('trip.stop.done') : next ? t('trip.stop.next') : t('trip.stop.later')}`}>
            <View className={`h-6 w-6 items-center justify-center rounded-full ${s.done ? 'bg-brand-emerald' : next ? 'bg-gold' : 'border-2 border-line-strong'}`}>
              {s.done && <Text className="text-xs font-bold text-white">✓</Text>}
            </View>
            <Text className={`flex-1 text-sm ${s.mine ? 'font-semibold text-ink' : 'text-ink-3'} ${s.done ? 'line-through opacity-60' : ''}`}>
              {label}
              {s.mine && s.location?.address ? ` (${s.location.address})` : ''}
            </Text>
            {next && <Text className="text-xs font-semibold text-gold-icon">{t('trip.stop.next')}</Text>}
          </View>
        );
      })}
    </View>
  );
}

/**
 * Task 9.4: the ride after a driver accepts. The driver's position moves live (Reverb
 * DriverLocationUpdated on private-trip.{id}); shared rides show the stop order; the
 * passenger can share a live link and send an SOS.
 */
export function ActiveTripScreen({
  booking,
  trip,
  safety,
  payment,
}: {
  booking: PassengerBooking;
  trip: PassengerTrip;
  safety?: BookingSafety;
  payment?: RidePayment | null;
}) {
  const queryClient = useQueryClient();
  const t = useT();
  const user = useAuthStore((s) => s.user)!;
  const [chatOpen, setChatOpen] = useState(false);
  const art = useSeasonArt();
  // Phase 19: a new ride check or chat message refreshes the booking at once.
  useChannel(`App.Models.User.${user.id}`, 'RideCheckChanged', () => queryClient.invalidateQueries({ queryKey: ['booking', booking.id] }));
  useChannel<{ booking_id: string }>(`App.Models.User.${user.id}`, 'TripMessageSent', (e) => {
    if (e.booking_id === booking.id) queryClient.invalidateQueries({ queryKey: ['booking', booking.id] });
  });
  const now = useNow();
  const [live, setLive] = useState<{ tripId: string; point: LatLng } | null>(null);
  const [sosResult, setSosResult] = useState<SosResult | null>(null);

  useChannel<DriverLocationEvent>(`trip.${trip.id}`, 'DriverLocationUpdated', (e) => setLive({ tripId: trip.id, point: { latitude: e.latitude, longitude: e.longitude } }));
  useChannel(`trip.${trip.id}`, 'TripStatusChanged', () => queryClient.invalidateQueries({ queryKey: ['booking', booking.id] }));

  // A newer live fix wins over the one in the last API response.
  const driverAt: LatLng | null = live?.tripId === trip.id ? live.point : trip.driver_location;
  const boarded = booking.status === 'BOARDED';
  const name = trip.driver.first_name ?? t('booking.yourDriver');
  const target = boarded ? booking.dropoff : booking.pickup;

  const sos = useMutation({
    mutationFn: async () => safetyApi.tripSos(trip.id, await whereAmI(driverAt ?? booking.pickup)),
    onSuccess: setSosResult,
  });

  let title: string;
  let detail: string | null = null;
  let waiting = false;
  if (boarded) {
    title = t('trip.toDropoff', { place: booking.dropoff.address ?? t('trip.yourDropoff') });
  } else if (trip.wait) {
    const left = Math.max(0, Math.ceil((new Date(trip.wait.ends_at).getTime() - now) / 1000));
    title = t('trip.atPickup', { name });
    waiting = left > 0;
    detail = waiting ? t('trip.waitLeft', { time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` }) : t('trip.waitUp');
  } else {
    title = t('trip.onTheWay', { name });
  }

  // Phase 36.4: from the town's past rides; refreshed with the booking every few seconds.
  const eta =
    trip.eta?.kind === 'PICKUP' && !boarded && !trip.wait
      ? t('trip.eta.pickup', { n: trip.eta.minutes })
      : trip.eta?.kind === 'DROPOFF' && boarded
        ? t('trip.eta.dropoff', { n: trip.eta.minutes })
        : null;

  const markers = [
    // Phase 44: in a season the driver is a small decorated tricycle instead of a pin.
    ...(driverAt ? [{ key: 'driver', point: driverAt, color: '#0F1E36', image: art?.marker, label: t('trip.tricycleOf', { name }) }] : []),
    { key: 'pickup', point: booking.pickup, color: '#047857', label: t('trip.yourPickup') },
    { key: 'dropoff', point: booking.dropoff, color: '#D97707', label: t('trip.yourDropoff') },
  ];

  return (
    <View className="flex-1 bg-canvas">
      <View className="h-64">
        <MapCanvas accessibilityLabel={driverAt ? t('trip.map.driver', { name }) : t('trip.map.waiting')} markers={markers} fit={driverAt ? [driverAt, target] : [booking.pickup, booking.dropoff]} />
        <View className="absolute left-3 top-3">
          <LiveBadge />
        </View>
      </View>

      <ScrollView contentContainerClassName="gap-4 p-4 pb-8">
        {safety?.ride_check && !safety.ride_check.answered && <RideCheckBanner check={safety.ride_check} refreshKey={['booking', booking.id]} />}

        <View className="gap-1 rounded-2xl border border-line bg-surface p-4" accessibilityLiveRegion="polite">
          <Text className="text-xl font-semibold text-ink">{title}</Text>
          {eta && <Text className="text-sm font-medium text-primary">{eta}</Text>}
          {detail && <Text className={`text-sm font-medium ${waiting ? 'text-primary' : 'text-brand-crimson dark:text-red-400'}`}>{detail}</Text>}
          <Text className="text-sm text-ink-3">
            {[trip.driver.body_number && t('trip.body', { n: trip.driver.body_number }), trip.driver.plate_number && t('trip.plate', { plate: trip.driver.plate_number }), trip.driver.make_model]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {trip.driver.rating_avg !== null && (
            <Text className="text-xs text-muted">
              ★ {trip.driver.rating_avg.toFixed(1)}
              {trip.driver.total_trips ? ` · ${t('trip.trips', { n: trip.driver.total_trips })}` : ''}
            </Text>
          )}
          {!driverAt && <Text className="text-xs text-muted">{t('trip.noLocation')}</Text>}
        </View>

        {safety?.can_chat && (
          <Pressable
            onPress={() => setChatOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`${t('trip.message', { name })}${safety.unread_messages ? `, ${t('account.notifications.new', { n: safety.unread_messages })}` : ''}`}
            className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-4 active:bg-surface-2"
          >
            <Ionicons name="chatbubble-ellipses-outline" size={20} className="text-ink" />
            <Text className="flex-1 text-base font-semibold text-ink">{t('trip.message', { name })}</Text>
            {safety.unread_messages > 0 && (
              <View className="min-w-6 items-center rounded-full bg-gold px-2 py-0.5">
                <Text className="text-xs font-bold text-white">{safety.unread_messages}</Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={18} className="text-faint" />
          </Pressable>
        )}

        {payment && <RidePaymentCard bookingId={booking.id} payment={payment} />}

        {booking.errand ? <ErrandStatusCard errand={booking.errand} /> : !boarded && <BoardingPinCard pin={booking.boarding_pin} />}

        {booking.trip_type !== 'IRIDE' && trip.stops.length > 2 && <StopList stops={trip.stops} />}

        <ShareTripButton url={booking.share_url} driverName={trip.driver.first_name} plate={trip.driver.plate_number} />

        <View className="gap-2">
          {sosResult ? (
            <View className="gap-2 rounded-2xl border border-brand-crimson/40 bg-brand-crimson/10 p-4" accessibilityRole="alert">
              <Text className="text-base font-semibold text-brand-crimson dark:text-red-400">{t('trip.sos.sent')}</Text>
              <Text className="text-sm text-ink-2">{sosResult.message}</Text>
              <Pressable onPress={() => Linking.openURL('tel:911')} accessibilityRole="button" className="items-center rounded-xl bg-brand-crimson py-3">
                <Text className="text-base font-semibold text-white">{t('trip.sos.call')}</Text>
              </Pressable>
              <Pressable onPress={() => sos.mutate()} accessibilityRole="button" className="items-center py-1">
                <Text className="text-sm font-semibold text-brand-crimson dark:text-red-400">{t('trip.sos.again')}</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <SosSlider onTrigger={() => sos.mutate()} busy={sos.isPending} />
              <Text className="text-center text-xs text-muted">{t('trip.sos.about')}</Text>
            </>
          )}
          <ErrorBox message={sos.error ? authErrorMessage(sos.error) : null} />
        </View>
      </ScrollView>

      <TripChatSheet
        visible={chatOpen}
        bookingId={booking.id}
        title={t('trip.chat', { name })}
        onClose={() => {
          setChatOpen(false);
          queryClient.invalidateQueries({ queryKey: ['booking', booking.id] });
        }}
      />
    </View>
  );
}
