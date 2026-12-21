import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, AnnouncementBanner, type LatLng, pitakaApi, placesApi, type SavedPlace, SeasonBanner, useAuthStore, useDeviceLocation, useTheme } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { type ReactNode, useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdCard } from '../../ads/AdCard';
import { TourAutoStart, useTourTarget } from '../../tour/AppTour';
import { DestinationQRScannerModal } from '../../components/DestinationQRScannerModal';
import { PickupMap } from '../../components/PickupMap';
import { useT, useTl } from '../../i18n';
import { FareEstimateSheet, type Mode } from './FareEstimateSheet';

/** The backend refuses anything less accurate (BookingOriginTrackerService::MAX_GPS_ACCURACY_METERS). */
const MAX_ACCURACY_METERS = 50;

type IconName = keyof typeof Ionicons.glyphMap;

/** "Good morning" before noon, "Good afternoon" until 6 pm, then "Good evening". */
function greetingKey(date: Date) {
  const h = date.getHours();
  return h < 12 ? ('home.morning' as const) : h < 18 ? ('home.afternoon' as const) : ('home.evening' as const);
}

/** Greeting above the empty states (no location yet); the map screen puts it in the sheet. */
function Header({ name }: { name: string }) {
  const t = useT();
  return (
    <View className="bg-surface px-5 pb-4 pt-5">
      <Text className="font-outfit text-[24px] leading-[30px] tracking-[-0.25px] text-ink">{t(greetingKey(new Date()), { name })}</Text>
      <SeasonBanner className="mt-3" />
      <AnnouncementBanner className="mt-3" />
    </View>
  );
}

type DropoffPick = { point: LatLng; name: string | null; saved?: boolean };

/** A round chip with an icon: the location pill and the saved-place shortcuts. */
function Chip({ icon, label, onPress, muted }: { icon: IconName; label: string; onPress: () => void; muted?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="flex-row items-center gap-1 rounded-full border border-outline bg-surface px-3.5 py-2 active:bg-field"
    >
      <Ionicons name={icon} size={16} className={muted ? 'text-ink-variant' : 'text-primary'} />
      <Text className={`font-jakarta-medium text-[12px] ${muted ? 'text-ink-variant' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}

/**
 * Ride, Pabili and Padala (Phase 24). The picked service opens the fare sheet in that mode once
 * a point is chosen on the map. Simple mode keeps to rides, like the fare sheet does.
 */
function Services({ selected, onSelect, simple }: { selected: Mode; onSelect: (mode: Mode) => void; simple: boolean }) {
  const t = useT();
  const tile = (key: Mode, icon: IconName, label: string, active = selected === key) => (
    <Pressable
      key={key}
      onPress={() => onSelect(key)}
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      accessibilityLabel={label}
      className={`flex-1 items-center justify-center gap-1 rounded-xl px-2 py-3 ${
        active ? 'border-2 border-accent bg-accent-tint' : 'border border-outline bg-field active:opacity-80'
      }`}
    >
      <Ionicons name={icon} size={24} className={active ? 'text-accent-icon' : 'text-primary'} />
      <Text className={`font-jakarta-semibold text-[15px] ${active ? 'text-accent-ink' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
  return (
    <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel={t('home.services')}>
      {tile('RIDE', 'car', t('home.service.ride'))}
      {!simple && tile('PABILI', 'bag-handle-outline', t('home.service.pabili'))}
      {!simple && tile('PADALA', 'cube-outline', t('home.service.padala'))}
    </View>
  );
}

/** Phase 45.3: the Pitaka balance on the home screen. Nothing while Pitaka is off. */
function PitakaTile() {
  const tl = useTl();
  const pitaka = useQuery({ queryKey: ['pitaka'], queryFn: pitakaApi.get, staleTime: 60_000 });
  if (!pitaka.data?.enabled) return null;
  const balance = `₱${pitaka.data.available.toFixed(2)}`;
  return (
    <Pressable
      onPress={() => router.push('/me/pitaka')}
      accessibilityRole="button"
      accessibilityLabel={tl('Pitaka, {balance}', { balance })}
      className="flex-row items-center gap-3 rounded-xl border border-outline bg-field px-4 py-3 active:opacity-80"
    >
      <Ionicons name="wallet-outline" size={20} className="text-primary" />
      <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">Pitaka</Text>
      <Text className="font-jakarta-bold text-[15px] text-ink">{balance}</Text>
      <Ionicons name="chevron-forward" size={18} className="text-ink-variant" />
    </Pressable>
  );
}

/**
 * Saved places as chips (Home, Work, others, Add) and recent drop-offs as rows, as in Grab.
 * A missing Home or Work explains how to add it (drop a pin, then "Save place").
 */
function Shortcuts({ onPick, onHint }: { onPick: (p: DropoffPick) => void; onHint: (text: string) => void }) {
  const t = useT();
  const places = useQuery({ queryKey: ['places'], queryFn: placesApi.list, staleTime: 60_000 });
  const saved = places.data?.saved ?? [];
  const recent = (places.data?.recent ?? []).slice(0, 3);
  const home = saved.find((p) => p.label === 'HOME');
  const work = saved.find((p) => p.label === 'WORK');
  const others = saved.filter((p) => p.label === 'OTHER').slice(0, 3);
  const pickSaved = (p: SavedPlace) => onPick({ point: { latitude: p.latitude, longitude: p.longitude }, name: p.name, saved: true });

  return (
    <View className="gap-4">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
        <Chip
          icon="home-outline"
          label={home ? t('fare.place.home') : t('home.addHome')}
          onPress={() => (home ? pickSaved(home) : onHint(t('home.hint.home')))}
        />
        <Chip
          icon="briefcase-outline"
          label={work ? t('fare.place.work') : t('home.addWork')}
          onPress={() => (work ? pickSaved(work) : onHint(t('home.hint.work')))}
        />
        {others.map((p) => (
          <Chip key={p.id} icon="bookmark-outline" label={p.name} onPress={() => pickSaved(p)} />
        ))}
        <Chip icon="add" label={t('home.add')} muted onPress={() => router.push('/me/places')} />
      </ScrollView>

      {recent.length > 0 && (
        <View className="gap-2">
          <Text className="font-jakarta-semibold text-[11px] uppercase tracking-[0.3px] text-ink-variant">{t('home.recent')}</Text>
          {recent.map((r) => (
            <Pressable
              key={`${r.latitude},${r.longitude}`}
              onPress={() => onPick({ point: { latitude: r.latitude, longitude: r.longitude }, name: r.name })}
              accessibilityRole="button"
              className="flex-row items-center gap-4 rounded-xl border border-outline bg-field p-3 active:opacity-80"
            >
              <View className="size-9 items-center justify-center rounded-full border border-outline bg-surface">
                <Ionicons name="time-outline" size={18} className="text-primary" />
              </View>
              <Text className="flex-1 font-jakarta-semibold text-[16px] text-ink" numberOfLines={1}>
                {r.name ?? t('home.pinned')}
              </Text>
              <Ionicons name="chevron-forward" size={18} className="text-ink-variant" />
            </Pressable>
          ))}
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
  const tl = useTl();
  return (
    <View className="flex-1 items-center justify-center px-8 pb-10">
      <View className="size-20 items-center justify-center rounded-full bg-primary/10">
        <View className="size-14 items-center justify-center rounded-full bg-primary/15">
          <Ionicons name={icon} size={28} className="text-primary" />
        </View>
      </View>
      <Text className="mt-6 text-center font-outfit text-[22px] tracking-[-0.25px] text-ink">{title}</Text>
      <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-muted">{body}</Text>
      {action && (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          className="mt-7 h-14 w-full max-w-[320px] flex-row items-center justify-center rounded-full bg-primary active:opacity-80"
        >
          <Text className="font-jakarta-bold text-[16px] text-on-primary">{action.label}</Text>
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
          <Text className="font-jakarta-semibold text-[13px] text-ink-3">{tl('Use test location (development only)')}</Text>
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
  const tl = useTl();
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
  const [hint, setHint] = useState<string | null>(null);
  // Phase 24: Ride, Pabili or Padala, picked on the tiles before choosing a point.
  const [service, setService] = useState<Mode>('RIDE');
  const pickService = (mode: Mode) => {
    setService(mode);
    setHint(mode === 'PABILI' ? t('home.pabili.hint') : mode === 'PADALA' ? t('home.padala.hint') : null);
  };
  // Bumping the key redraws the map centred on the passenger again.
  const [recenter, setRecenter] = useState(0);
  const { isDark, colors } = useTheme();

  const name = user.first_name || user.full_name?.split(' ')[0] || '';

  // The light map needs dark status bar icons (light ones in dark mode); the other tabs keep their navy bar.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(isDark ? 'light' : 'dark');
      return () => setStatusBarStyle('light');
    }, [isDark]),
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
        <ActivityIndicator color={colors.primary} size="large" />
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

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <TourAutoStart />
      <View className="flex-1" {...mapTarget}>
        {/* While blocked, taps on the map do nothing: a drop-off cannot be booked from here. */}
        <PickupMap key={recenter} fix={fix} dropoff={dropoff?.point ?? null} onSelectDropoff={(point) => !blocked && setDropoff({ point, name: null })} />
        <View pointerEvents="box-none" className="absolute left-4 right-4 top-4 flex-row items-center justify-between gap-2">
          <View pointerEvents="none" className="flex-row items-center gap-1 rounded-full border border-outline bg-surface px-3.5 py-2 shadow-sm">
            <Ionicons name="location" size={16} className={state.test ? 'text-gold' : 'text-primary'} />
            <Text className="font-jakarta-medium text-[12px] text-ink">{state.test ? tl('Test location') : t('home.gpsShort', { m: Math.round(fix.accuracy) })}</Text>
          </View>
          <Pressable
            onPress={() => setRecenter((n) => n + 1)}
            accessibilityRole="button"
            accessibilityLabel={t('home.recenter')}
            className="size-10 items-center justify-center rounded-full border border-outline bg-surface shadow-sm active:bg-field"
          >
            <Ionicons name="locate" size={20} className="text-ink" />
          </Pressable>
        </View>
        {state.test && (
          <Pressable onPress={retry} accessibilityRole="button" className="absolute left-4 top-16 rounded-full bg-surface px-3 py-1.5 shadow-sm">
            <Text className="font-jakarta-semibold text-xs text-ink">{tl('Use real GPS')}</Text>
          </Pressable>
        )}
      </View>

      {blocked ? (
        <View className="-mt-6 flex-row gap-3 rounded-t-3xl border-t border-outline bg-surface px-5 pb-6 pt-5" accessibilityRole="alert">
          <Ionicons name="warning" size={22} className="text-brand-crimson dark:text-red-400" />
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[16px] text-brand-crimson dark:text-red-400">{blocked.title}</Text>
            <Text className="mt-1 font-jakarta text-[14px] leading-5 text-ink-3">{blocked.body}</Text>
          </View>
        </View>
      ) : dropoff ? (
        <FareEstimateSheet fix={fix} dropoff={dropoff.point} dropoffName={dropoff.name} saved={dropoff.saved} initialMode={simple ? 'RIDE' : service} onCancel={() => setDropoff(null)} />
      ) : (
        <View className="-mt-6 max-h-[64%] rounded-t-3xl border-t border-outline bg-surface">
          <ScrollView contentContainerClassName="gap-4 px-4 pb-4 pt-2" keyboardShouldPersistTaps="handled">
            <View className="h-1 w-10 self-center rounded-full bg-outline" />
            <View>
              <Text className="font-outfit text-[24px] leading-[30px] tracking-[-0.25px] text-ink">{t(greetingKey(new Date()), { name })}</Text>
              <Text className="mt-0.5 font-jakarta-medium text-[12px] leading-4 text-ink-variant">{t('home.sub')}</Text>
            </View>
            <SeasonBanner />
            <AnnouncementBanner />

            <View className="flex-row items-center gap-2 rounded-2xl border border-outline bg-field py-1.5 pl-4 pr-2">
              <Pressable onPress={() => setHint(t('home.searchHint'))} accessibilityRole="button" className="flex-1 flex-row items-center gap-2 py-2">
                <Ionicons name="search" size={22} className="text-primary" />
                <Text className="font-jakarta-semibold text-[16px] text-ink">{t('home.whereShort')}</Text>
              </Pressable>
              <View {...qrTarget}>
                <Pressable
                  onPress={() => setScanning(true)}
                  accessibilityRole="button"
                  accessibilityLabel={t('home.scanShort')}
                  className="size-8 items-center justify-center rounded-xl border border-outline bg-surface active:opacity-80"
                >
                  <Ionicons name="scan-outline" size={18} className="text-ink-variant" />
                </Pressable>
              </View>
            </View>
            {hint && <Text className="-mt-2 font-jakarta text-[13px] leading-5 text-ink-variant">{hint}</Text>}

            <Services selected={simple ? 'RIDE' : service} onSelect={pickService} simple={simple} />
            {!simple && <PitakaTile />}

            <View {...shortcutsTarget}>
              <Shortcuts onPick={setDropoff} onHint={setHint} />
            </View>
            {!simple && <AdCard placement="RIDE_HOME" at={fix} variant="compact" />}
          </ScrollView>
        </View>
      )}

      <DestinationQRScannerModal
        visible={scanning}
        from={fix}
        onClose={() => setScanning(false)}
        onPick={(d) => setDropoff({ point: d.point, name: d.name })}
      />
    </SafeAreaView>
  );
}
