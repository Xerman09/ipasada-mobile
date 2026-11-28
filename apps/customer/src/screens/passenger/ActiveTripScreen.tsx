import {
  authErrorMessage,
  type DriverLocationEvent,
  ErrorBox,
  type LatLng,
  LiveBadge,
  type PassengerBooking,
  type PassengerTrip,
  safetyApi,
  type SosResult,
  type TripStop,
  useChannel,
} from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { BoardingPinCard } from '../../components/BoardingPinCard';
import { MapCanvas } from '../../components/map/MapCanvas';
import { ShareTripButton } from '../../components/ShareTripButton';
import { SosSlider } from '../../components/SosSlider';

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
  return (
    <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
      <Text className="text-sm font-semibold text-brand-navy">Stops on this shared ride</Text>
      {stops.map((s, i) => {
        const label = `${s.kind === 'PICKUP' ? 'Pickup' : 'Drop-off'} · ${s.mine ? 'you' : 'another passenger'}`;
        const next = !s.done && stops.slice(0, i).every((p) => p.done);
        return (
          <View key={i} className="flex-row items-center gap-3" accessible accessibilityLabel={`${label}, ${s.done ? 'done' : next ? 'next' : 'later'}`}>
            <View className={`h-6 w-6 items-center justify-center rounded-full ${s.done ? 'bg-brand-emerald' : next ? 'bg-brand-amber' : 'border-2 border-slate-300'}`}>
              {s.done && <Text className="text-xs font-bold text-white">✓</Text>}
            </View>
            <Text className={`flex-1 text-sm ${s.mine ? 'font-semibold text-brand-navy' : 'text-slate-600'} ${s.done ? 'line-through opacity-60' : ''}`}>
              {label}
              {s.mine && s.location?.address ? ` (${s.location.address})` : ''}
            </Text>
            {next && <Text className="text-xs font-semibold text-brand-amber">Next</Text>}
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
export function ActiveTripScreen({ booking, trip }: { booking: PassengerBooking; trip: PassengerTrip }) {
  const queryClient = useQueryClient();
  const now = useNow();
  const [live, setLive] = useState<{ tripId: string; point: LatLng } | null>(null);
  const [sosResult, setSosResult] = useState<SosResult | null>(null);

  useChannel<DriverLocationEvent>(`trip.${trip.id}`, 'DriverLocationUpdated', (e) => setLive({ tripId: trip.id, point: { latitude: e.latitude, longitude: e.longitude } }));
  useChannel(`trip.${trip.id}`, 'TripStatusChanged', () => queryClient.invalidateQueries({ queryKey: ['booking', booking.id] }));

  // A newer live fix wins over the one in the last API response.
  const driverAt: LatLng | null = live?.tripId === trip.id ? live.point : trip.driver_location;
  const boarded = booking.status === 'BOARDED';
  const name = trip.driver.first_name ?? 'Your driver';
  const target = boarded ? booking.dropoff : booking.pickup;

  const sos = useMutation({
    mutationFn: async () => safetyApi.tripSos(trip.id, await whereAmI(driverAt ?? booking.pickup)),
    onSuccess: setSosResult,
  });

  let title: string;
  let detail: string | null = null;
  if (boarded) {
    title = `On the way to ${booking.dropoff.address ?? 'your drop-off'}`;
  } else if (trip.wait) {
    const left = Math.max(0, Math.ceil((new Date(trip.wait.ends_at).getTime() - now) / 1000));
    title = `${name} is at your pickup`;
    detail = left > 0 ? `Free waiting time left: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Waiting time is up. Please board now, or the ride may be cancelled.';
  } else {
    title = `${name} is on the way`;
  }

  const markers = [
    ...(driverAt ? [{ key: 'driver', point: driverAt, color: '#0F1E36', label: `${name}'s tricycle` }] : []),
    { key: 'pickup', point: booking.pickup, color: '#0284C7', label: 'Your pickup' },
    { key: 'dropoff', point: booking.dropoff, color: '#F59E0B', label: 'Your drop-off' },
  ];

  return (
    <View className="flex-1 bg-brand-canvas">
      <View className="h-64">
        <MapCanvas accessibilityLabel={`Map of your ride. ${driverAt ? `${name}'s tricycle is shown.` : 'Waiting for the tricycle\'s location.'}`} markers={markers} fit={driverAt ? [driverAt, target] : [booking.pickup, booking.dropoff]} />
        <View className="absolute left-3 top-3">
          <LiveBadge />
        </View>
      </View>

      <ScrollView contentContainerClassName="gap-4 p-4 pb-8">
        <View className="gap-1 rounded-2xl border border-slate-200 bg-white p-4" accessibilityLiveRegion="polite">
          <Text className="text-xl font-semibold text-brand-navy">{title}</Text>
          {detail && <Text className={`text-sm font-medium ${detail.startsWith('Free') ? 'text-brand-sky' : 'text-brand-crimson'}`}>{detail}</Text>}
          <Text className="text-sm text-slate-600">
            {[trip.driver.body_number && `Body no. ${trip.driver.body_number}`, trip.driver.plate_number && `Plate ${trip.driver.plate_number}`, trip.driver.make_model]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {trip.driver.rating_avg !== null && (
            <Text className="text-xs text-slate-500">
              ★ {trip.driver.rating_avg.toFixed(1)}
              {trip.driver.total_trips ? ` · ${trip.driver.total_trips} trips` : ''}
            </Text>
          )}
          {!driverAt && <Text className="text-xs text-slate-500">{"The tricycle's location shows once the driver's app sends it."}</Text>}
        </View>

        {!boarded && <BoardingPinCard pin={booking.boarding_pin} />}

        {booking.trip_type !== 'IRIDE' && trip.stops.length > 2 && <StopList stops={trip.stops} />}

        <ShareTripButton url={booking.share_url} driverName={trip.driver.first_name} plate={trip.driver.plate_number} />

        <View className="gap-2">
          {sosResult ? (
            <View className="gap-2 rounded-2xl border border-brand-crimson/40 bg-brand-crimson/10 p-4" accessibilityRole="alert">
              <Text className="text-base font-semibold text-brand-crimson">SOS sent</Text>
              <Text className="text-sm text-slate-700">{sosResult.message}</Text>
              <Pressable onPress={() => Linking.openURL('tel:911')} accessibilityRole="button" className="items-center rounded-xl bg-brand-crimson py-3">
                <Text className="text-base font-semibold text-white">Call 911</Text>
              </Pressable>
              <Pressable onPress={() => sos.mutate()} accessibilityRole="button" className="items-center py-1">
                <Text className="text-sm font-semibold text-brand-crimson">Send my location again</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <SosSlider onTrigger={() => sos.mutate()} busy={sos.isPending} />
              <Text className="text-center text-xs text-slate-500">Alerts the iPasada command center with your location and texts your emergency contacts.</Text>
            </>
          )}
          <ErrorBox message={sos.error ? authErrorMessage(sos.error) : null} />
        </View>
      </ScrollView>
    </View>
  );
}
