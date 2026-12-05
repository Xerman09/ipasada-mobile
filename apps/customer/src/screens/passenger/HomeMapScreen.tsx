import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, AnnouncementBanner, type LatLng, placesApi, type SavedPlace, useAuthStore, useDeviceLocation } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { type ReactNode, useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdCard } from '../../ads/AdCard';
import { TourAutoStart, useTourTarget } from '../../tour/AppTour';
import { DestinationQRScannerModal } from '../../components/DestinationQRScannerModal';
import { PickupMap } from '../../components/PickupMap';
import { useT } from '../../i18n';
import { FareEstimateSheet } from './FareEstimateSheet';

/** The backend refuses anything less accurate (BookingOriginTrackerService::MAX_GPS_ACCURACY_METERS). */
const MAX_ACCURACY_METERS = 50;

type IconName = keyof typeof Ionicons.glyphMap;

/** "Good morning" before noon, "Good afternoon" until 6 pm, then "Good evening". */
function greetingKey(date: Date) {
  const h = date.getHours();
  return h < 12 ? ('home.morning' as const) : h < 18 ? ('home.afternoon' as const) : ('home.evening' as const);
}

/** White header with the greeting; the home tab draws its own instead of the navy bar. */
function Header({ name }: { name: string }) {
  const t = useT();
  return (
    <View className="bg-surface px-5 pb-4 pt-5">
      <Text className="font-jakarta-medium text-[14px] text-muted">{t(greetingKey(new Date()), { name })}</Text>
      <Text className="mt-0.5 font-jakarta-extrabold text-[26px] leading-8 tracking-[-0.6px] text-ink">{t('home.whereTo')}</Text>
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
  const t = useT();
  const places = useQuery({ queryKey: ['places'], queryFn: placesApi.list, staleTime: 60_000 });
  const [hint, setHint] = useState<string | null>(null);
  const saved = places.data?.saved ?? [];
  const recent = (places.data?.recent ?? []).slice(0, 3);
  const home = saved.find((p) => p.label === 'HOME');
  const work = saved.find((p) => p.label === 'WORK');
  const others = saved.filter((p) => p.label === 'OTHER').slice(0, 3);
  const pickSaved = (p: SavedPlace) => onPick({ point: { latitude: p.latitude, longitude: p.longitude }, name: p.name, saved: true });

  const shortcut = (which: 'home' | 'work', icon: keyof typeof Ionicons.glyphMap, place: SavedPlace | undefined) => (
    <Pressable
      key={which}
      onPress={() => (place ? pickSaved(place) : setHint(t(which === 'home' ? 'home.hint.home' : 'home.hint.work')))}
      accessibilityRole="button"
      accessibilityLabel={place ? t(which === 'home' ? 'home.goHome' : 'home.goWork') : t(which === 'home' ? 'home.addHome' : 'home.addWork')}
      className="flex-1 flex-row items-center gap-2.5 rounded-2xl bg-surface-3 px-3.5 py-3 active:opacity-80"
    >
      <View className="size-8 items-center justify-center rounded-full bg-surface">
        <Ionicons name={icon} size={16} className="text-ink" />
      </View>
      <View className="flex-1">
        <Text className="font-jakarta-bold text-[15px] text-ink">{t(which === 'home' ? 'fare.place.home' : 'fare.place.work')}</Text>
        <Text className="font-jakarta text-[12px] text-muted" numberOfLines={1}>
          {place ? t('home.tapToGo') : t('home.add')}
        </Text>
      </View>
    </Pressable>
  );

  const row = (key: string, icon: keyof typeof Ionicons.glyphMap, title: string, onPress: () => void) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="button" className="flex-row items-center gap-3 py-2.5 active:opacity-70">
      <View className="size-8 items-center justify-center rounded-full bg-surface-3">
        <Ionicons name={icon} size={16} className="text-muted" />
      </View>
      <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink" numberOfLines={1}>
        {title}
      </Text>
      <Ionicons name="chevron-forward" size={16} className="text-line-strong dark:text-faint" />
    </Pressable>
  );

  return (
    <View className="gap-2">
      <View className="flex-row gap-2.5">
        {shortcut('home', 'home', home)}
        {shortcut('work', 'briefcase', work)}
      </View>
      {hint && <Text className="font-jakarta text-[13px] leading-5 text-muted">{hint}</Text>}
      {(others.length > 0 || recent.length > 0) && (
        <View>
          {others.map((p) => row(p.id, 'bookmark', p.name, () => pickSaved(p)))}
          {recent.map((r) =>
            row(`${r.latitude},${r.longitude}`, 'time-outline', r.name ?? t('home.pinned'), () =>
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
      <View className="size-20 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-400/10">
        <View className="size-14 items-center justify-center rounded-full bg-brand-amber/20">
          <Ionicons name={icon} size={28} className="text-amber-700 dark:text-amber-300" />
        </View>
      </View>
      <Text className="mt-6 text-center font-jakarta-extrabold text-[22px] tracking-[-0.4px] text-ink">{title}</Text>
      <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-muted">{body}</Text>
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
          className="mt-6 flex-row items-center gap-1.5 rounded-full border border-dashed border-line-strong px-4 py-2.5"
        >
          <Ionicons name="construct-outline" size={14} className="text-muted" />
          <Text className="font-jakarta-semibold text-[13px] text-ink-3">Use test location (development only)</Text>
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
  const t = useT();
  // Phase 27: simple mode leaves out the ad.
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me, staleTime: 60_000 });
  const simple = me.data?.preferences?.simple_mode ?? false;
  const { state, retry, startTestLocation } = useDeviceLocation();
  const [dropoff, setDropoff] = useState<DropoffPick | null>(null);
  const [scanning, setScanning] = useState(false);
  const mapTarget = useTourTarget('map');
  const shortcutsTarget = useTourTarget('shortcuts');
  const qrTarget = useTourTarget('qr');

  const name = user.first_name || user.full_name?.split(' ')[0] || '';

  // The white header needs dark status bar icons; the other tabs keep their navy bar.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('dark');
      return () => setStatusBarStyle('light');
    }, []),
  );

  const screen = (body: ReactNode) => (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <Header name={name} />
      {body}
    </SafeAreaView>
  );

  if (state.status === 'loading') {
    return screen(
      <View className="flex-1 items-center justify-center gap-4 bg-surface">
        <ActivityIndicator color="#F59E0B" size="large" />
        <Text className="font-jakarta-medium text-[15px] text-muted">{t('home.finding')}</Text>
      </View>,
    );
  }

  if (state.status === 'denied' && state.approximate) {
    return screen(
      <EmptyState
        icon="locate"
        title={t('home.precise.title')}
        body={state.canAskAgain ? t('home.precise.ask') : Platform.OS === 'ios' ? t('home.precise.ios') : t('home.precise.android')}
        onTestLocation={startTestLocation}
        action={state.canAskAgain ? { label: t('home.precise.use'), onPress: retry } : { label: t('home.openSettings'), onPress: () => Linking.openSettings() }}
      />,
    );
  }

  if (state.status === 'denied') {
    return screen(
      <EmptyState
        icon="location"
        title={state.blocked ? t('home.blocked.title') : t('home.location.title')}
        body={state.blocked ? t('home.blocked.body') : t('home.location.body')}
        onTestLocation={startTestLocation}
        action={
          state.canAskAgain
            ? { label: t('home.location.allow'), onPress: retry }
            : Platform.OS === 'web'
              ? { label: t('common.tryAgain'), onPress: retry }
              : { label: t('home.openSettings'), onPress: () => Linking.openSettings() }
        }
        note={
          <View className="mt-5 flex-row items-center gap-1.5">
            <Ionicons name="lock-closed" size={13} className="text-faint" />
            <Text className="font-jakarta text-[13px] text-muted">{t('home.location.note')}</Text>
          </View>
        }
      />,
    );
  }

  if (state.status === 'unavailable') {
    return screen(
      <EmptyState
        icon="navigate-circle-outline"
        title={t('home.off.title')}
        body={state.message}
        action={{ label: t('common.tryAgain'), onPress: retry }}
        onTestLocation={startTestLocation}
      />,
    );
  }

  const { fix } = state;
  const blocked = fix.mocked
    ? { title: t('home.mock.title'), body: t('home.mock.body') }
    : fix.accuracy > MAX_ACCURACY_METERS
      ? {
          title: t('home.waiting.title'),
          body:
            fix.accuracy > 1000
              ? t('home.waiting.km', { km: Math.round(fix.accuracy / 1000) })
              : t('home.waiting.m', { m: Math.round(fix.accuracy), max: MAX_ACCURACY_METERS }),
        }
      : null;

  return screen(
    <>
      <TourAutoStart />
      <View className="flex-1" {...mapTarget}>
        {/* While blocked, taps on the map do nothing: a drop-off cannot be booked from here. */}
        <PickupMap fix={fix} dropoff={dropoff?.point ?? null} onSelectDropoff={(point) => !blocked && setDropoff({ point, name: null })} />
        <View pointerEvents="none" className="absolute left-3 top-3 flex-row items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 shadow-sm">
          <View className={`size-2 rounded-full ${state.test ? 'bg-brand-amber' : 'bg-brand-emerald'}`} />
          <Text className="font-jakarta-semibold text-xs text-ink-2">{state.test ? 'Test location' : t('home.gps', { m: Math.round(fix.accuracy) })}</Text>
        </View>
        {state.test && (
          <Pressable onPress={retry} accessibilityRole="button" className="absolute left-3 top-12 rounded-full bg-surface px-3 py-1.5 shadow-sm">
            <Text className="font-jakarta-semibold text-xs text-ink">Use real GPS</Text>
          </Pressable>
        )}
      </View>

      {blocked ? (
        <View className="flex-row gap-3 rounded-t-[28px] bg-surface px-5 pb-6 pt-5 shadow-lg" accessibilityRole="alert">
          <Ionicons name="warning" size={22} className="text-brand-crimson dark:text-red-400" />
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[16px] text-brand-crimson dark:text-red-400">{blocked.title}</Text>
            <Text className="mt-1 font-jakarta text-[14px] leading-5 text-ink-3">{blocked.body}</Text>
          </View>
        </View>
      ) : dropoff ? (
        <FareEstimateSheet fix={fix} dropoff={dropoff.point} dropoffName={dropoff.name} saved={dropoff.saved} onCancel={() => setDropoff(null)} />
      ) : (
        <View className="gap-3 rounded-t-[28px] bg-surface px-5 pb-6 pt-3 shadow-lg">
          <View className="h-1 w-10 self-center rounded-full bg-line" />
          <View {...shortcutsTarget}>
            <Shortcuts onPick={setDropoff} />
          </View>
          {!simple && <AdCard placement="RIDE_HOME" at={fix} variant="compact" />}
          <View className="flex-row items-center justify-center gap-1.5 py-1">
            <Ionicons name="location-outline" size={14} className="text-faint" />
            <Text className="font-jakarta text-[13px] text-muted">{t('home.tapMap')}</Text>
          </View>
          <View {...qrTarget}>
            <Pressable
              onPress={() => setScanning(true)}
              accessibilityRole="button"
              className="h-14 flex-row items-center justify-center gap-2 rounded-full bg-brand-navy dark:bg-slate-100 active:opacity-90"
            >
              <Ionicons name="qr-code-outline" size={18} className="text-white dark:text-brand-navy" />
              <Text className="font-jakarta-bold text-[16px] text-white dark:text-brand-navy">{t('home.scan')}</Text>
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
