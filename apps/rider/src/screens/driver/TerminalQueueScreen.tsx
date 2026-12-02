import { authErrorMessage, driverApi, ErrorBox, LiveBadge, type PhotoSource, type QueueStatus, useChannel, useDeviceLocation } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { PreShiftSelfieModal } from '../../components/PreShiftSelfieModal';
import { mmss, useNow } from '../../hooks/useNow';

/** The backend drops a slot whose heartbeat stops; 30 s keeps well inside its window. */
const HEARTBEAT_MS = 30_000;

/**
 * Task 9.5: the driver's place in the terminal line, live over private-terminal.{id}
 * (TerminalQueueUpdated). While open it sends a heartbeat with the GPS fix every 30 s, so the
 * geofence check knows the driver is still at the terminal.
 */
export function TerminalQueueScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { state: location } = useDeviceLocation();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [beat, setBeat] = useState<{ at: number; error: string | null } | null>(null);
  const [selfieOpen, setSelfieOpen] = useState(false);
  const [removed, setRemoved] = useState<string | null>(null);

  const queue = useQuery({ queryKey: ['queue-status'], queryFn: driverApi.queueStatus, refetchInterval: 30_000 });
  const status: QueueStatus | undefined = queue.data;

  useChannel(status?.terminal ? `terminal.${status.terminal.id}` : null, 'TerminalQueueUpdated', () => {
    queryClient.invalidateQueries({ queryKey: ['queue-status'] });
  });

  // Heartbeats use the newest fix without restarting the timer on every GPS update.
  const fix = useRef(location.status === 'ready' ? location.fix : null);
  useEffect(() => {
    fix.current = location.status === 'ready' ? location.fix : null;
  });

  const inQueue = !!status?.in_queue;
  useEffect(() => {
    if (!inQueue) return;
    const send = () => {
      const f = fix.current;
      if (!f) return;
      driverApi
        .heartbeat({ latitude: f.latitude, longitude: f.longitude, is_mock_gps: f.mocked })
        .then((r) => {
          setBeat({ at: Date.now(), error: null });
          if (r.removed_reason) setRemoved(r.message ?? 'You left the line.');
          queryClient.invalidateQueries({ queryKey: ['queue-status'] });
        })
        .catch((e) => setBeat({ at: Date.now(), error: authErrorMessage(e) }));
    };
    const first = setTimeout(send, 2000);
    const t = setInterval(send, HEARTBEAT_MS);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [inQueue, queryClient]);

  // Phase 19: the mid-shift selfie, asked at a random time during a long wait in line.
  const selfie = useMutation({
    mutationFn: (photo: PhotoSource) => driverApi.selfieCheck(photo),
    onSuccess: () => {
      setSelfieOpen(false);
      queryClient.invalidateQueries({ queryKey: ['queue-status'] });
    },
  });
  const due = status?.selfie_check_due_at ? new Date(status.selfie_check_due_at).getTime() : null;
  const now = useNow(!!due);

  const leave = useMutation({
    mutationFn: driverApi.leaveQueue,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue-status'] });
      router.back();
    },
  });

  if (queue.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-slate">
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }

  if (!status?.in_queue || !status.terminal) {
    return (
      <View className="flex-1 gap-4 bg-brand-slate p-5">
        {removed && (
          <View className="rounded-xl border border-brand-crimson/50 bg-brand-crimson/10 p-3" accessibilityRole="alert">
            <Text className="text-sm text-red-100">{removed}</Text>
          </View>
        )}
        <Text className="text-lg font-semibold text-white">You are not in a queue</Text>
        <Text className="text-sm text-slate-300">Turn on your shift on the dashboard and take a pre-shift selfie at your terminal to join.</Text>
        <Pressable onPress={() => router.back()} accessibilityRole="button" className="items-center rounded-xl bg-brand-amber py-3">
          <Text className="text-base font-semibold text-brand-navy">Back to dashboard</Text>
        </Pressable>
      </View>
    );
  }

  const t = status.terminal;
  const line = Math.max(t.drivers_in_line, status.position ?? 1);
  const outside = t.your_distance_meters !== null && t.your_distance_meters > t.allowed_distance_meters;

  return (
    <ScrollView
      className="flex-1 bg-brand-slate"
      contentContainerClassName="gap-4 p-4"
      refreshControl={<RefreshControl refreshing={queue.isRefetching} onRefresh={() => void queue.refetch()} tintColor="#F59E0B" />}
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-semibold text-white">{t.name}</Text>
        <LiveBadge />
      </View>

      {due && (
        <View className="gap-3 rounded-2xl border border-brand-amber/60 bg-brand-amber/15 p-4" accessibilityRole="alert">
          <Text className="text-base font-semibold text-white">Quick selfie check</Text>
          <Text className="text-sm text-slate-200">
            Take a selfie to keep your place. Time left: {mmss(Math.max(0, due - now))}. This makes sure the approved driver is still the one driving.
          </Text>
          <Pressable onPress={() => setSelfieOpen(true)} accessibilityRole="button" className="items-center rounded-xl bg-brand-amber py-3 active:opacity-80">
            <Text className="text-base font-semibold text-brand-navy">Take selfie</Text>
          </Pressable>
        </View>
      )}

      <View className="items-center gap-1 rounded-3xl border border-white/10 bg-brand-navy py-8" accessible accessibilityLiveRegion="polite" accessibilityLabel={`You are number ${status.position} in line`}>
        <Text className="text-xs font-semibold uppercase tracking-widest text-slate-400">Your place</Text>
        <Text className="text-7xl font-bold text-brand-amber">#{status.position}</Text>
        <Text className="text-sm text-slate-300">
          {status.status === 'OFFERED'
            ? 'You have a ride offer. Answer it now.'
            : status.drivers_ahead === 0
              ? 'You are next for a ride.'
              : `${status.drivers_ahead} ahead · about ${status.estimated_wait_minutes} min`}
        </Text>
      </View>

      <View className="gap-2 rounded-2xl border border-white/10 bg-brand-navy p-4">
        <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400">The line · {t.drivers_in_line} tricycles</Text>
        <View className="flex-row flex-wrap gap-2" accessible accessibilityLabel={`${t.drivers_in_line} tricycles in line; you are number ${status.position}`}>
          {Array.from({ length: line }, (_, i) => i + 1).map((n) => (
            <View key={n} className={`h-10 w-10 items-center justify-center rounded-full ${n === status.position ? 'bg-brand-amber' : n < (status.position ?? 0) ? 'bg-white/20' : 'border border-white/20'}`}>
              <Text className={`text-sm font-semibold ${n === status.position ? 'text-brand-navy' : 'text-slate-300'}`}>{n === status.position ? 'You' : n}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className={`gap-1 rounded-2xl border p-4 ${outside ? 'border-brand-crimson/50 bg-brand-crimson/10' : 'border-white/10 bg-brand-navy'}`}>
        <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400">Location check</Text>
        {location.status !== 'ready' ? (
          <Text className="text-sm text-red-200">
            {location.status === 'loading' ? 'Finding your location…' : 'Location is off. Your place is lost if the app cannot confirm you are at the terminal.'}
          </Text>
        ) : (
          <Text className={`text-sm ${outside ? 'text-red-200' : 'text-slate-300'}`}>
            {t.your_distance_meters === null
              ? 'Sending your first location…'
              : outside
                ? `You are ${t.your_distance_meters} m from the terminal. Go back within ${t.allowed_distance_meters} m or you will lose your place.`
                : `At the terminal (${t.your_distance_meters} m, allowed ${t.allowed_distance_meters} m).`}
          </Text>
        )}
        <Text className="text-xs text-slate-500">
          {beat
            ? beat.error
              ? `Last update failed: ${beat.error}`
              : `Location shared at ${new Date(beat.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`
            : 'Shares your location every 30 seconds while this screen is open.'}
        </Text>
      </View>

      <ErrorBox message={leave.error ? authErrorMessage(leave.error) : null} />
      {confirmLeave ? (
        <View className="gap-2 rounded-2xl border border-brand-crimson/40 bg-brand-crimson/10 p-4">
          <Text className="text-sm text-white">Leave the queue? You will lose your place #{status.position}.</Text>
          <View className="flex-row gap-2">
            <Pressable onPress={() => leave.mutate()} disabled={leave.isPending} accessibilityRole="button" className="flex-1 items-center rounded-xl bg-brand-crimson py-3">
              <Text className="text-base font-semibold text-white">{leave.isPending ? 'Leaving…' : 'Leave queue'}</Text>
            </Pressable>
            <Pressable onPress={() => setConfirmLeave(false)} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-white/20 py-3">
              <Text className="text-base font-semibold text-white">Stay</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable onPress={() => setConfirmLeave(true)} disabled={status.status === 'OFFERED'} accessibilityRole="button" className="items-center rounded-xl border border-white/20 py-3">
          <Text className="text-base font-semibold text-slate-200">Leave queue</Text>
        </Pressable>
      )}
      <PreShiftSelfieModal
        visible={selfieOpen}
        terminalName={t.name}
        busy={selfie.isPending}
        error={selfie.error ? authErrorMessage(selfie.error) : null}
        onClose={() => setSelfieOpen(false)}
        onConfirm={(photo) => selfie.mutate(photo)}
      />
    </ScrollView>
  );
}
