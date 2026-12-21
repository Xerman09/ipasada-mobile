import {
  AnnouncementBanner,
  authErrorMessage,
  driverApi,
  LiveBadge,
  type LocationState,
  type PhotoSource,
  PushOffCard,
  type TerminalOption,
  useAuthStore,
  useDeviceLocation,
} from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Switch, View } from 'react-native';
import { Text, useTheme } from '@itrike/shared';

import { BonusCard } from '../../components/driver/BonusCard';
import { DemandHintCard } from '../../components/driver/DemandHintCard';
import { PreShiftSelfieModal } from '../../components/PreShiftSelfieModal';
import { useTl } from '../../i18n';

const km = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

function TerminalPicker({ location, retry, onJoin }: { location: LocationState; retry: () => void; onJoin: (t: TerminalOption) => void }) {
  const tl = useTl();
  const here = location.status === 'ready' ? { latitude: Number(location.fix.latitude.toFixed(4)), longitude: Number(location.fix.longitude.toFixed(4)) } : undefined;
  const terminals = useQuery({ queryKey: ['terminals', here], queryFn: () => driverApi.terminals(here), enabled: location.status !== 'loading' });

  if (location.status === 'loading' || terminals.isLoading) return <ActivityIndicator className="mt-3 self-start" color="#F59E0B" />;

  return (
    <View className="mt-3 gap-2">
      {location.status !== 'ready' && (
        <Pressable onPress={retry} accessibilityRole="button" className="rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3">
          <Text className="text-sm text-red-700 dark:text-red-200">{tl('Turn on location to join a queue. The app checks that you are at the terminal. Tap to try again.')}</Text>
        </Pressable>
      )}
      {location.status === 'ready' && location.fix.mocked && <Text className="text-sm text-red-700 dark:text-red-200">{tl('Turn off mock location apps to join a queue.')}</Text>}
      {terminals.error && <Text className="text-sm text-red-700 dark:text-red-200">{authErrorMessage(terminals.error)}</Text>}
      {terminals.data?.length === 0 && <Text className="text-sm text-ink-2">{tl('Your TODA has no open terminals right now.')}</Text>}
      {terminals.data?.map((t) => {
        const near = t.your_distance_meters !== null && t.your_distance_meters <= t.allowed_distance_meters;
        const ok = t.can_join && near && location.status === 'ready' && !location.fix.mocked;
        return (
          <View key={t.id} className="gap-2 rounded-xl border border-ink/10 bg-canvas p-3">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-1">
                <Text className="text-base font-medium text-ink">{t.name}</Text>
                <Text className="text-xs text-muted">
                  {tl('{n} in line', { n: t.drivers_in_line })}{t.your_distance_meters !== null ? tl(' · {your_distance_meters} away', { your_distance_meters: km(t.your_distance_meters) }) : ''}
                </Text>
              </View>
              <Pressable
                onPress={() => onJoin(t)}
                disabled={!ok}
                accessibilityRole="button"
                accessibilityLabel={tl('Join the queue at {name}', { name: t.name })}
                className={`rounded-xl px-4 py-2.5 ${ok ? 'bg-brand-amber' : 'bg-ink/10'}`}
              >
                <Text className={`text-sm font-semibold ${ok ? 'text-brand-navy' : 'text-faint'}`}>{tl('Join')}</Text>
              </Pressable>
            </View>
            {!t.can_join ? (
              <Text className="text-xs text-red-700 dark:text-red-200">{t.message}</Text>
            ) : (
              !near && t.your_distance_meters !== null && <Text className="text-xs text-muted">{tl('Go to the terminal first (within {allowed_distance_meters} m).', { allowed_distance_meters: t.allowed_distance_meters })}</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

/**
 * Task 9.5 rider home: credit wallet, shift switch, and the way into a terminal queue
 * (terminal list, then the Gate 6 pre-shift selfie). Ride offers pop up over every screen
 * (IncomingRideModal in the root layout).
 */
export function DriverDashboardScreen() {
  const tl = useTl();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user)!;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [shiftOn, setShiftOn] = useState(false);
  const [joining, setJoining] = useState<TerminalOption | null>(null);
  const [confirmOff, setConfirmOff] = useState(false);
  const { state: location, retry } = useDeviceLocation();

  const wallet = useQuery({ queryKey: ['wallet'], queryFn: driverApi.wallet });
  const queue = useQuery({ queryKey: ['queue-status'], queryFn: driverApi.queueStatus, refetchInterval: 30_000 });
  const trip = useQuery({ queryKey: ['current-trip'], queryFn: driverApi.currentTrip, refetchInterval: 30_000 });
  const status = queue.data;
  // A driver already in a terminal queue is on shift, whatever the switch was left at.
  const onShift = shiftOn || !!status?.in_queue;
  // Opened without signal: the driver may well be in line, so never call that "off shift".
  const shiftUnknown = !shiftOn && status === undefined;

  const join = useMutation({
    mutationFn: (selfie: PhotoSource) => {
      if (location.status !== 'ready') throw new Error('No location');
      const { latitude, longitude, mocked } = location.fix;
      return driverApi.joinQueue(joining!.id, { latitude, longitude, is_mock_gps: mocked }, selfie);
    },
    onSuccess: (res) => {
      queryClient.setQueryData(['queue-status'], res);
      setJoining(null);
      router.push('/queue');
    },
  });

  const leave = useMutation({
    mutationFn: driverApi.leaveQueue,
    onSuccess: () => {
      setConfirmOff(false);
      setShiftOn(false);
      queryClient.invalidateQueries({ queryKey: ['queue-status'] });
    },
  });

  const toggleShift = (on: boolean) => {
    if (!on && status?.in_queue) {
      setConfirmOff(true); // going off shift means leaving the line
      return;
    }
    setShiftOn(on);
  };

  const balance = wallet.data?.balance ?? 0;
  const ride = trip.data ?? null;
  const nextStop = ride?.bookings.find((b) => b.status === 'ACCEPTED' || b.status === 'BOARDED');

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerClassName="gap-4 p-4"
      refreshControl={
        <RefreshControl
          refreshing={wallet.isRefetching || queue.isRefetching}
          onRefresh={() => {
            wallet.refetch();
            queue.refetch();
            void queryClient.invalidateQueries({ queryKey: ['announcements'] });
            void queryClient.invalidateQueries({ queryKey: ['driver-incentives'] });
          }}
          tintColor="#F59E0B"
        />
      }
    >
      <AnnouncementBanner />
      <PushOffCard body={tl('You may miss ride offers when the app is closed.')} />
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xl font-semibold text-ink">{user.full_name ? tl('Hi {name}', { name: user.full_name.split(' ')[0] }) : tl('Hi there')}</Text>
          <LiveBadge />
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-sm font-medium text-ink-2">{shiftUnknown ? tl('Checking your shift…') : onShift ? tl('On shift') : tl('Off shift')}</Text>
          <Switch
            value={onShift}
            onValueChange={toggleShift}
            disabled={shiftUnknown || status?.status === 'OFFERED' || !!ride}
            trackColor={{ false: colors['line-strong'], true: '#10B981' }}
            thumbColor="#FFFFFF"
            accessibilityLabel={tl('On shift')}
          />
        </View>
      </View>

      {confirmOff && (
        <View className="gap-2 rounded-2xl border border-brand-crimson/40 bg-brand-crimson/10 p-4">
          <Text className="text-sm text-ink">{tl('Going off shift takes you out of the queue at {name}. You will lose your place #{position}.', { name: status?.terminal?.name, position: status?.position })}</Text>
          {leave.error && <Text className="text-sm text-red-700 dark:text-red-200">{authErrorMessage(leave.error)}</Text>}
          <View className="flex-row gap-2">
            <Pressable onPress={() => leave.mutate()} disabled={leave.isPending} accessibilityRole="button" className="flex-1 items-center rounded-xl bg-brand-crimson py-3">
              <Text className="text-base font-semibold text-white">{leave.isPending ? tl('Leaving…') : tl('Go off shift')}</Text>
            </Pressable>
            <Pressable onPress={() => setConfirmOff(false)} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-ink/20 py-3">
              <Text className="text-base font-semibold text-ink">{tl('Stay on')}</Text>
            </Pressable>
          </View>
        </View>
      )}

      {ride && (
        <Pressable
          onPress={() => router.push('/trip')}
          accessibilityRole="button"
          accessibilityLabel={tl('Open your current trip')}
          className="gap-2 rounded-2xl border border-brand-emerald/50 bg-brand-emerald/10 p-4"
        >
          <Text className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-brand-emerald">
            {ride.bookings.length === 1 ? tl('Trip in progress · 1 passenger') : tl('Trip in progress · {n} passengers', { n: ride.bookings.length })}
          </Text>
          <Text className="text-lg font-semibold text-ink">
            {!nextStop
              ? tl('Everyone is dropped off. Finish the trip.')
              : nextStop.status === 'BOARDED'
                ? tl('Drop off {name} at {place}', { name: nextStop.passenger.name, place: nextStop.dropoff?.address ?? tl('the pinned location') })
                : tl('Pick up {name} at {place}', { name: nextStop.passenger.name, place: nextStop.pickup?.address ?? tl('the pinned location') })}
          </Text>
          <Text className="text-sm font-semibold text-emerald-700 dark:text-brand-emerald">{tl('Open trip ›')}</Text>
        </Pressable>
      )}

      <View className="rounded-2xl border border-ink/10 bg-surface p-4">
        <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{tl('Credit wallet')}</Text>
        {wallet.isLoading ? (
          <ActivityIndicator className="mt-3 self-start" color="#F59E0B" />
        ) : wallet.isError ? (
          <Text className="mt-2 text-sm text-red-600 dark:text-red-300">{tl('Could not load your wallet. Pull down to retry.')}</Text>
        ) : (
          <>
            <Text className={`mt-2 text-4xl font-semibold ${balance < 0 ? 'text-red-600 dark:text-red-400' : 'text-ink'}`}>₱{balance.toFixed(2)}</Text>
            {wallet.data?.is_locked ? (
              <Text className="mt-1 text-sm text-red-600 dark:text-red-300">{wallet.data.message ?? tl('Top up with your TODA to join a queue again.')}</Text>
            ) : (
              <Text className="mt-1 text-sm text-muted">{tl('10% commission is taken from here after each trip.')}</Text>
            )}
          </>
        )}
      </View>

      <BonusCard />

      {!ride && <DemandHintCard />}

      <View className="rounded-2xl border border-ink/10 bg-surface p-4">
        <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{tl('Terminal queue')}</Text>
        {queue.isLoading ? (
          <ActivityIndicator className="mt-3 self-start" color="#F59E0B" />
        ) : status?.in_queue ? (
          <Pressable onPress={() => router.push('/queue')} accessibilityRole="button" accessibilityLabel={tl('You are number {position} at {name}. Open the queue.', { position: status.position, name: status.terminal?.name })}>
            <Text className="mt-2 text-5xl font-semibold text-amber-700 dark:text-brand-amber">#{status.position}</Text>
            <Text className="mt-1 text-sm text-ink-2">
              {status.status === 'OFFERED' ? tl('You have a ride offer. Answer it now.') : tl('{name} · {drivers_ahead} ahead · about {estimated_wait_minutes} min', { name: status.terminal?.name, drivers_ahead: status.drivers_ahead, estimated_wait_minutes: status.estimated_wait_minutes })}
            </Text>
            <Text className="mt-2 text-sm font-semibold text-amber-700 dark:text-brand-amber">{tl('Open queue ›')}</Text>
          </Pressable>
        ) : onShift && !ride ? (
          <TerminalPicker location={location} retry={retry} onJoin={setJoining} />
        ) : (
          <Text className="mt-2 text-base text-ink-2">{ride ? tl('You are on a ride.') : shiftUnknown ? tl('No signal to check your queue. If you were in line, your place shows again once you have signal.') : tl('Turn on your shift to join your terminal queue.')}</Text>
        )}
      </View>

      {/* Mounted only while open, so camera permission is checked afresh each time (e.g. after the driver allows it in settings). */}
      {joining && (
        <PreShiftSelfieModal
          visible
          terminalName={joining.name}
          busy={join.isPending}
          error={join.error ? authErrorMessage(join.error) : null}
          onClose={() => {
            join.reset();
            setJoining(null);
          }}
          onConfirm={(selfie) => join.mutate(selfie)}
        />
      )}
    </ScrollView>
  );
}
