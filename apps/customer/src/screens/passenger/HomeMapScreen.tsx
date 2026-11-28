import Ionicons from '@expo/vector-icons/Ionicons';
import { type LatLng, useAuthStore, useDeviceLocation } from '@itrike/shared';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { type ReactNode, useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DestinationQRScannerModal } from '../../components/DestinationQRScannerModal';
import { PickupMap } from '../../components/PickupMap';
import { FareEstimateSheet } from './FareEstimateSheet';

/** The backend refuses anything less accurate (BookingOriginTrackerService::MAX_GPS_ACCURACY_METERS). */
const MAX_ACCURACY_METERS = 50;

type IconName = keyof typeof Ionicons.glyphMap;

/** "Good morning" before noon, "Good afternoon" until 6 pm, then "Good evening". */
function greetingFor(date: Date): string {
  const h = date.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** White header with the greeting; the home tab draws its own instead of the navy bar. */
function Header({ name }: { name: string }) {
  return (
    <View className="bg-white px-5 pb-4 pt-5">
      <Text className="font-jakarta-medium text-[14px] text-slate-500">
        {greetingFor(new Date())}, {name}
      </Text>
      <Text className="mt-0.5 font-jakarta-extrabold text-[26px] leading-8 tracking-[-0.6px] text-brand-navy">Where to today?</Text>
    </View>
  );
}

/** A centred message with an icon and one action, for when the map cannot show yet. */
function EmptyState({
  icon,
  title,
  body,
  action,
  note,
}: {
  icon: IconName;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
  note?: ReactNode;
}) {
  return (
    <View className="flex-1 items-center justify-center px-8 pb-10">
      <View className="size-20 items-center justify-center rounded-full bg-amber-50">
        <View className="size-14 items-center justify-center rounded-full bg-brand-amber/20">
          <Ionicons name={icon} size={28} color="#B45309" />
        </View>
      </View>
      <Text className="mt-6 text-center font-jakarta-extrabold text-[22px] tracking-[-0.4px] text-brand-navy">{title}</Text>
      <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-slate-500">{body}</Text>
      {action && (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          className="mt-7 h-14 w-full max-w-[320px] flex-row items-center justify-center rounded-full bg-brand-amber active:opacity-80"
        >
          <Text className="font-jakarta-bold text-[16px] text-brand-navy">{action.label}</Text>
        </Pressable>
      )}
      {note}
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

  const name = user.first_name || user.full_name?.split(' ')[0] || 'there';

  // The white header needs dark status bar icons; the other tabs keep their navy bar.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('dark');
      return () => setStatusBarStyle('light');
    }, []),
  );

  const screen = (body: ReactNode) => (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <Header name={name} />
      {body}
    </SafeAreaView>
  );

  if (state.status === 'loading') {
    return screen(
      <View className="flex-1 items-center justify-center gap-4 bg-white">
        <ActivityIndicator color="#F59E0B" size="large" />
        <Text className="font-jakarta-medium text-[15px] text-slate-500">Finding your location…</Text>
      </View>,
    );
  }

  if (state.status === 'denied') {
    return screen(
      <EmptyState
        icon="location"
        title="Turn on location"
        body={
          Platform.OS === 'web'
            ? 'Your pickup is where you are. Allow location for this site in your browser settings, then try again.'
            : 'Your pickup is where you are, so your driver can find you.'
        }
        action={
          state.canAskAgain
            ? { label: 'Allow location', onPress: retry }
            : Platform.OS === 'web'
              ? { label: 'Try again', onPress: retry }
              : { label: 'Open settings', onPress: () => Linking.openSettings() }
        }
        note={
          <View className="mt-5 flex-row items-center gap-1.5">
            <Ionicons name="lock-closed" size={13} color="#94A3B8" />
            <Text className="font-jakarta text-[13px] text-slate-400">Used only while you book and ride.</Text>
          </View>
        }
      />,
    );
  }

  if (state.status === 'unavailable') {
    return screen(<EmptyState icon="navigate-circle-outline" title="Location is off" body={state.message} action={{ label: 'Try again', onPress: retry }} />);
  }

  const { fix } = state;
  const blocked = fix.mocked
    ? { title: 'Mock location detected', body: 'Turn off any mock or fake location app, then come back. iPasada only books rides from your real location.' }
    : fix.accuracy > MAX_ACCURACY_METERS
      ? {
          title: 'Waiting for a precise location',
          body: `Your location is only accurate to about ${Math.round(fix.accuracy)} m. Move to an open area or turn on precise location (needs ${MAX_ACCURACY_METERS} m or better).`,
        }
      : null;

  return screen(
    <>
      <View className="flex-1">
        {/* While blocked, taps on the map do nothing: a drop-off cannot be booked from here. */}
        <PickupMap fix={fix} dropoff={dropoff?.point ?? null} onSelectDropoff={(point) => !blocked && setDropoff({ point, name: null })} />
        <View pointerEvents="none" className="absolute left-3 top-3 flex-row items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-sm">
          <View className="size-2 rounded-full bg-brand-emerald" />
          <Text className="font-jakarta-semibold text-xs text-slate-700">GPS ±{Math.round(fix.accuracy)} m</Text>
        </View>
      </View>

      {blocked ? (
        <View className="flex-row gap-3 rounded-t-[28px] bg-white px-5 pb-6 pt-5 shadow-lg" accessibilityRole="alert">
          <Ionicons name="warning" size={22} color="#DC2626" />
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[16px] text-brand-crimson">{blocked.title}</Text>
            <Text className="mt-1 font-jakarta text-[14px] leading-5 text-slate-600">{blocked.body}</Text>
          </View>
        </View>
      ) : dropoff ? (
        <FareEstimateSheet fix={fix} dropoff={dropoff.point} dropoffName={dropoff.name} onCancel={() => setDropoff(null)} />
      ) : (
        <View className="gap-3 rounded-t-[28px] bg-white px-5 pb-6 pt-3 shadow-lg">
          <View className="h-1 w-10 self-center rounded-full bg-slate-200" />
          <View className="flex-row items-center gap-3 rounded-2xl bg-slate-100 px-4 py-4">
            <Ionicons name="location" size={20} color="#B45309" />
            <View className="flex-1">
              <Text className="font-jakarta-bold text-[16px] text-brand-navy">Set your drop-off</Text>
              <Text className="font-jakarta text-[13px] text-slate-500">Tap the map to drop a pin</Text>
            </View>
          </View>
          <Pressable
            onPress={() => setScanning(true)}
            accessibilityRole="button"
            className="h-14 flex-row items-center justify-center gap-2 rounded-full bg-brand-navy active:opacity-90"
          >
            <Ionicons name="qr-code-outline" size={18} color="#FFFFFF" />
            <Text className="font-jakarta-bold text-[16px] text-white">Scan destination QR</Text>
          </Pressable>
        </View>
      )}

      <DestinationQRScannerModal
        visible={scanning}
        from={fix}
        onClose={() => setScanning(false)}
        onPick={(d) => setDropoff({ point: d.point, name: d.name })}
      />
    </>,
  );
}
