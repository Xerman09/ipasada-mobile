import Ionicons from '@expo/vector-icons/Ionicons';
import { AnnouncementBanner, type LatLng, placesApi, type SavedPlace, useAuthStore, useDeviceLocation } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { type ReactNode, useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdCard } from '../../ads/AdCard';
import { TourAutoStart, useTourTarget } from '../../tour/AppTour';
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
      <AnnouncementBanner className="mt-3" />
    </View>
  );
}

type DropoffPick = { point: LatLng; name: string | null; saved?: boolean };

/**
 * "Where to?" shortcuts, as in Grab: Home and Work, other saved places, then recent drop-offs.
 * A missing Home or Work explains how to add it (drop a pin, then "Save place").
 */
function Shortcuts({ onPick }: { onPick: (p: DropoffPick) => void }) {
  const places = useQuery({ queryKey: ['places'], queryFn: placesApi.list, staleTime: 60_000 });
  const [hint, setHint] = useState<string | null>(null);
  const saved = places.data?.saved ?? [];
  const recent = (places.data?.recent ?? []).slice(0, 3);
  const home = saved.find((p) => p.label === 'HOME');
  const work = saved.find((p) => p.label === 'WORK');
  const others = saved.filter((p) => p.label === 'OTHER').slice(0, 3);
  const pickSaved = (p: SavedPlace) => onPick({ point: { latitude: p.latitude, longitude: p.longitude }, name: p.name, saved: true });

  const shortcut = (label: string, icon: keyof typeof Ionicons.glyphMap, place: SavedPlace | undefined) => (
    <Pressable
      key={label}
      onPress={() => (place ? pickSaved(place) : setHint(`Drop a pin on your ${label.toLowerCase()} on the map, then tap “Save place”.`))}
      accessibilityRole="button"
      accessibilityLabel={place ? `Go ${label === 'Home' ? 'home' : 'to work'}` : `Add ${label.toLowerCase()}`}
      className="flex-1 flex-row items-center gap-2.5 rounded-2xl bg-slate-100 px-3.5 py-3 active:opacity-80"
    >
      <View className="size-8 items-center justify-center rounded-full bg-white">
        <Ionicons name={icon} size={16} color="#0F1E36" />
      </View>
      <View className="flex-1">
        <Text className="font-jakarta-bold text-[15px] text-brand-navy">{label}</Text>
        <Text className="font-jakarta text-[12px] text-slate-500" numberOfLines={1}>
          {place ? 'Tap to go' : 'Add'}
        </Text>
      </View>
    </Pressable>
  );

  const row = (key: string, icon: keyof typeof Ionicons.glyphMap, title: string, onPress: () => void) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="button" className="flex-row items-center gap-3 py-2.5 active:opacity-70">
      <View className="size-8 items-center justify-center rounded-full bg-slate-100">
        <Ionicons name={icon} size={16} color="#64748B" />
      </View>
      <Text className="flex-1 font-jakarta-semibold text-[15px] text-brand-navy" numberOfLines={1}>
        {title}
      </Text>
      <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
    </Pressable>
  );

  return (
    <View className="gap-2">
      <View className="flex-row gap-2.5">
        {shortcut('Home', 'home', home)}
        {shortcut('Work', 'briefcase', work)}
      </View>
      {hint && <Text className="font-jakarta text-[13px] leading-5 text-slate-500">{hint}</Text>}
      {(others.length > 0 || recent.length > 0) && (
        <View>
          {others.map((p) => row(p.id, 'bookmark', p.name, () => pickSaved(p)))}
          {recent.map((r) =>
            row(`${r.latitude},${r.longitude}`, 'time-outline', r.name ?? 'Pinned spot', () =>
              onPick({ point: { latitude: r.latitude, longitude: r.longitude }, name: r.name }),
            ),
          )}
        </View>
      )}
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
  onTestLocation,
}: {
  icon: IconName;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
  note?: ReactNode;
  /** Development only: try the app with a fixed test pickup. */
  onTestLocation?: () => void;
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
      {onTestLocation && (
        <Pressable
          onPress={onTestLocation}
          accessibilityRole="button"
          hitSlop={8}
          className="mt-6 flex-row items-center gap-1.5 rounded-full border border-dashed border-slate-300 px-4 py-2.5"
        >
          <Ionicons name="construct-outline" size={14} color="#64748B" />
          <Text className="font-jakarta-semibold text-[13px] text-slate-600">Use test location (development only)</Text>
        </Pressable>
      )}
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
  const { state, retry, startTestLocation } = useDeviceLocation();
  const [dropoff, setDropoff] = useState<DropoffPick | null>(null);
  const [scanning, setScanning] = useState(false);
  const mapTarget = useTourTarget('map');
  const shortcutsTarget = useTourTarget('shortcuts');
  const qrTarget = useTourTarget('qr');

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

  if (state.status === 'denied' && state.approximate) {
    return screen(
      <EmptyState
        icon="locate"
        title="Turn on precise location"
        body={
          state.canAskAgain
            ? 'iPasada needs your exact spot so your driver can find you. Tap below and choose “Precise”.'
            : Platform.OS === 'ios'
              ? 'iPasada needs your exact spot so your driver can find you. In Settings › Location, turn on “Precise Location”.'
              : 'iPasada needs your exact spot so your driver can find you. In Settings › Permissions › Location, turn on “Use precise location”.'
        }
        onTestLocation={startTestLocation}
        action={state.canAskAgain ? { label: 'Use precise location', onPress: retry } : { label: 'Open settings', onPress: () => Linking.openSettings() }}
      />,
    );
  }

  if (state.status === 'denied') {
    return screen(
      <EmptyState
        icon="location"
        title={state.blocked ? 'Location is blocked' : 'Turn on location'}
        body={
          state.blocked
            ? 'Your browser is blocking location for this site. Click the icon at the left of the address bar, set Location to Allow, then tap Try again.'
            : 'Your pickup is where you are, so your driver can find you.'
        }
        onTestLocation={startTestLocation}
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
    return screen(
      <EmptyState
        icon="navigate-circle-outline"
        title="Location is off"
        body={state.message}
        action={{ label: 'Try again', onPress: retry }}
        onTestLocation={startTestLocation}
      />,
    );
  }

  const { fix } = state;
  const blocked = fix.mocked
    ? { title: 'Mock location detected', body: 'Turn off any mock or fake location app, then come back. iPasada only books rides from your real location.' }
    : fix.accuracy > MAX_ACCURACY_METERS
      ? {
          title: 'Waiting for a precise location',
          body:
            fix.accuracy > 1000
              ? `Your phone is sharing only an approximate area (about ${Math.round(fix.accuracy / 1000)} km). Turn on precise location for this app or site in your phone's location settings.`
              : `Your location is only accurate to about ${Math.round(fix.accuracy)} m. Move to an open area or turn on precise location (needs ${MAX_ACCURACY_METERS} m or better).`,
        }
      : null;

  return screen(
    <>
      <TourAutoStart />
      <View className="flex-1" {...mapTarget}>
        {/* While blocked, taps on the map do nothing: a drop-off cannot be booked from here. */}
        <PickupMap fix={fix} dropoff={dropoff?.point ?? null} onSelectDropoff={(point) => !blocked && setDropoff({ point, name: null })} />
        <View pointerEvents="none" className="absolute left-3 top-3 flex-row items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-sm">
          <View className={`size-2 rounded-full ${state.test ? 'bg-brand-amber' : 'bg-brand-emerald'}`} />
          <Text className="font-jakarta-semibold text-xs text-slate-700">{state.test ? 'Test location' : `GPS ±${Math.round(fix.accuracy)} m`}</Text>
        </View>
        {state.test && (
          <Pressable onPress={retry} accessibilityRole="button" className="absolute left-3 top-12 rounded-full bg-white px-3 py-1.5 shadow-sm">
            <Text className="font-jakarta-semibold text-xs text-brand-navy">Use real GPS</Text>
          </Pressable>
        )}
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
        <FareEstimateSheet fix={fix} dropoff={dropoff.point} dropoffName={dropoff.name} saved={dropoff.saved} onCancel={() => setDropoff(null)} />
      ) : (
        <View className="gap-3 rounded-t-[28px] bg-white px-5 pb-6 pt-3 shadow-lg">
          <View className="h-1 w-10 self-center rounded-full bg-slate-200" />
          <View {...shortcutsTarget}>
            <Shortcuts onPick={setDropoff} />
          </View>
          <AdCard placement="RIDE_HOME" at={fix} variant="compact" />
          <View className="flex-row items-center justify-center gap-1.5 py-1">
            <Ionicons name="location-outline" size={14} color="#94A3B8" />
            <Text className="font-jakarta text-[13px] text-slate-500">Or tap the map to drop a pin</Text>
          </View>
          <View {...qrTarget}>
            <Pressable
              onPress={() => setScanning(true)}
              accessibilityRole="button"
              className="h-14 flex-row items-center justify-center gap-2 rounded-full bg-brand-navy active:opacity-90"
            >
              <Ionicons name="qr-code-outline" size={18} color="#FFFFFF" />
              <Text className="font-jakarta-bold text-[16px] text-white">Scan destination QR</Text>
            </Pressable>
          </View>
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
