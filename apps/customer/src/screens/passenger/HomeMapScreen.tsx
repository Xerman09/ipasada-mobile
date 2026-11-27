import { type LatLng, PrimaryButton, useAuthStore } from '@itrike/shared';
import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Text, View } from 'react-native';

import { DestinationQRScannerModal } from '../../components/DestinationQRScannerModal';
import { PickupMap } from '../../components/PickupMap';
import { useDeviceLocation } from '../../lib/useDeviceLocation';
import { FareEstimateSheet } from './FareEstimateSheet';

/** The backend refuses anything less accurate (BookingOriginTrackerService::MAX_GPS_ACCURACY_METERS). */
const MAX_ACCURACY_METERS = 50;

function Notice({ title, body, action }: { title: string; body: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="m-4 gap-3 rounded-2xl border border-slate-200 bg-white p-4">
      <Text className="text-base font-semibold text-brand-navy">{title}</Text>
      <Text className="text-sm text-slate-600">{body}</Text>
      {action && <PrimaryButton label={action.label} onPress={action.onPress} />}
    </View>
  );
}

/**
 * Task 9.3 passenger home: the map centred on the passenger's GPS position with its accuracy
 * circle. The pickup is where they are (the origin check compares the two); the drop-off is
 * a tap on the map or a scanned TODA destination poster. Mock locations are refused here,
 * before the backend refuses them too.
 */
export function HomeMapScreen() {
  const user = useAuthStore((s) => s.user)!;
  const { state, retry } = useDeviceLocation();
  const [dropoff, setDropoff] = useState<{ point: LatLng; name: string | null } | null>(null);
  const [scanning, setScanning] = useState(false);

  const greeting = (
    <View className="bg-brand-navy px-4 pb-4">
      <Text className="text-sm text-slate-300">Hi {user.full_name?.split(' ')[0] ?? 'there'}, where to today?</Text>
    </View>
  );

  if (state.status === 'loading') {
    return (
      <View className="flex-1 bg-brand-canvas">
        {greeting}
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator color="#F59E0B" size="large" />
          <Text className="text-sm text-slate-600">Finding your location…</Text>
        </View>
      </View>
    );
  }

  if (state.status === 'denied') {
    return (
      <View className="flex-1 bg-brand-canvas">
        {greeting}
        <Notice
          title="iTrike needs your location"
          body={
            Platform.OS === 'web'
              ? 'Your pickup is where you are. Allow location for this site in your browser settings, then try again.'
              : 'Your pickup is where you are, so drivers can find you. Allow location access to book a ride.'
          }
          action={state.canAskAgain ? { label: 'Allow location', onPress: retry } : Platform.OS === 'web' ? { label: 'Try again', onPress: retry } : { label: 'Open settings', onPress: () => Linking.openSettings() }}
        />
      </View>
    );
  }

  if (state.status === 'unavailable') {
    return (
      <View className="flex-1 bg-brand-canvas">
        {greeting}
        <Notice title="Location is off" body={state.message} action={{ label: 'Try again', onPress: retry }} />
      </View>
    );
  }

  const { fix } = state;
  const blocked = fix.mocked
    ? { title: 'Mock location detected', body: 'Turn off any mock or fake location app, then come back. iTrike only books rides from your real location.' }
    : fix.accuracy > MAX_ACCURACY_METERS
      ? {
          title: 'Waiting for a precise location',
          body: `Your location is only accurate to about ${Math.round(fix.accuracy)} m. Move to an open area or turn on precise location (needs ${MAX_ACCURACY_METERS} m or better).`,
        }
      : null;

  return (
    <View className="flex-1 bg-brand-canvas">
      {greeting}
      <View className="flex-1">
        {/* While blocked, taps on the map do nothing: a drop-off cannot be booked from here. */}
        <PickupMap fix={fix} dropoff={dropoff?.point ?? null} onSelectDropoff={(point) => !blocked && setDropoff({ point, name: null })} />
        <View pointerEvents="none" className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1">
          <Text className="text-xs text-slate-700">GPS ±{Math.round(fix.accuracy)} m</Text>
        </View>
      </View>

      {blocked ? (
        <View className="rounded-t-3xl border border-brand-crimson/30 bg-white p-4" accessibilityRole="alert">
          <Text className="text-base font-semibold text-brand-crimson">{blocked.title}</Text>
          <Text className="mt-1 text-sm text-slate-600">{blocked.body}</Text>
        </View>
      ) : dropoff ? (
        <FareEstimateSheet fix={fix} dropoff={dropoff.point} dropoffName={dropoff.name} onCancel={() => setDropoff(null)} />
      ) : (
        <View className="gap-3 rounded-t-3xl border border-slate-200 bg-white p-4">
          <Text className="text-base font-medium text-brand-navy">Where are you going?</Text>
          <Text className="text-sm text-slate-600">Tap the map to drop a pin, or scan the QR poster of a TODA destination.</Text>
          <Pressable onPress={() => setScanning(true)} accessibilityRole="button" className="flex-row items-center justify-center gap-2 rounded-xl bg-brand-navy px-3 py-3 active:opacity-90">
            <Text className="text-base font-semibold text-white">Scan destination QR</Text>
          </Pressable>
        </View>
      )}

      <DestinationQRScannerModal
        visible={scanning}
        from={fix}
        onClose={() => setScanning(false)}
        onPick={(d) => setDropoff({ point: d.point, name: d.name })}
      />
    </View>
  );
}
