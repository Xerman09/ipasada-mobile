import { authErrorMessage, driverApi, ErrorBox, LiveBadge, type PhotoSource, type QueueStatus, useChannel, useDeviceLocation } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';

import { PreShiftSelfieModal } from '../../components/PreShiftSelfieModal';
import { mmss, useNow } from '../../hooks/useNow';
import { useT } from '../../i18n';

/** The backend drops a slot whose heartbeat stops; 30 s keeps well inside its window. */
const HEARTBEAT_MS = 30_000;

/**
 * Task 9.5: the driver's place in the terminal line, live over private-terminal.{id}
 * (TerminalQueueUpdated). While open it sends a heartbeat with the GPS fix every 30 s, so the
 * geofence check knows the driver is still at the terminal.
 */
export function TerminalQueueScreen() {
  const router = useRouter();
  const tr = useT();
  const leftLine = tr('queue.leftLine');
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
          if (r.removed_reason) setRemoved(r.message ?? leftLine);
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
  }, [inQueue, queryClient, leftLine]);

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
        <Text className="text-lg font-semibold text-white">{tr('queue.notIn')}</Text>
        <Text className="text-sm text-slate-300">{tr('queue.notIn.body')}</Text>
        <Pressable onPress={() => router.back()} accessibilityRole="button" className="items-center rounded-xl bg-brand-amber py-3">
          <Text className="text-base font-semibold text-brand-navy">{tr('trip.back')}</Text>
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
          <Text className="text-base font-semibold text-white">{tr('queue.selfie')}</Text>
          <Text className="text-sm text-slate-200">{tr('queue.selfie.body', { time: mmss(Math.max(0, due - now)) })}</Text>
          <Pressable onPress={() => setSelfieOpen(true)} accessibilityRole="button" className="items-center rounded-xl bg-brand-amber py-3 active:opacity-80">
            <Text className="text-base font-semibold text-brand-navy">{tr('queue.takeSelfie')}</Text>
          </Pressable>
        </View>
      )}

      <View className="items-center gap-1 rounded-3xl border border-white/10 bg-brand-navy py-8" accessible accessibilityLiveRegion="polite" accessibilityLabel={tr('queue.place.a11y', { n: status.position ?? '' })}>
        <Text className="text-xs font-semibold uppercase tracking-widest text-slate-400">{tr('queue.place')}</Text>
        <Text className="text-7xl font-bold text-brand-amber">#{status.position}</Text>
        <Text className="text-sm text-slate-300">
          {status.status === 'OFFERED'
            ? tr('queue.offered')
            : status.drivers_ahead === 0
              ? tr('queue.next')
              : tr('queue.ahead', { n: status.drivers_ahead ?? 0, min: status.estimated_wait_minutes ?? 0 })}
        </Text>
      </View>

      <View className="gap-2 rounded-2xl border border-white/10 bg-brand-navy p-4">
        <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400">{tr('queue.line', { n: t.drivers_in_line })}</Text>
        <View className="flex-row flex-wrap gap-2" accessible accessibilityLabel={tr('queue.line.a11y', { n: t.drivers_in_line, pos: status.position ?? '' })}>
          {Array.from({ length: line }, (_, i) => i + 1).map((n) => (
            <View key={n} className={`h-10 w-10 items-center justify-center rounded-full ${n === status.position ? 'bg-brand-amber' : n < (status.position ?? 0) ? 'bg-white/20' : 'border border-white/20'}`}>
              <Text className={`text-sm font-semibold ${n === status.position ? 'text-brand-navy' : 'text-slate-300'}`}>{n === status.position ? tr('queue.you') : n}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className={`gap-1 rounded-2xl border p-4 ${outside ? 'border-brand-crimson/50 bg-brand-crimson/10' : 'border-white/10 bg-brand-navy'}`}>
        <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400">{tr('queue.location')}</Text>
        {location.status !== 'ready' ? (
          <Text className="text-sm text-red-200">
            {location.status === 'loading' ? tr('queue.location.finding') : tr('queue.location.off')}
          </Text>
        ) : (
          <Text className={`text-sm ${outside ? 'text-red-200' : 'text-slate-300'}`}>
            {t.your_distance_meters === null
              ? tr('queue.location.first')
              : outside
                ? tr('queue.location.outside', { m: t.your_distance_meters, max: t.allowed_distance_meters })
                : tr('queue.location.ok', { m: t.your_distance_meters, max: t.allowed_distance_meters })}
          </Text>
        )}
        <Text className="text-xs text-slate-500">
          {beat
            ? beat.error
              ? tr('queue.beat.failed', { error: beat.error })
              : tr('queue.beat.at', { time: new Date(beat.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }) })
            : tr('queue.beat.note')}
        </Text>
      </View>

      <ErrorBox message={leave.error ? authErrorMessage(leave.error) : null} />
      {confirmLeave ? (
        <View className="gap-2 rounded-2xl border border-brand-crimson/40 bg-brand-crimson/10 p-4">
          <Text className="text-sm text-white">{tr('queue.leave.confirm', { n: status.position ?? '' })}</Text>
          <View className="flex-row gap-2">
            <Pressable onPress={() => leave.mutate()} disabled={leave.isPending} accessibilityRole="button" className="flex-1 items-center rounded-xl bg-brand-crimson py-3">
              <Text className="text-base font-semibold text-white">{leave.isPending ? tr('queue.leaving') : tr('queue.leave')}</Text>
            </Pressable>
            <Pressable onPress={() => setConfirmLeave(false)} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-white/20 py-3">
              <Text className="text-base font-semibold text-white">{tr('queue.stay')}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable onPress={() => setConfirmLeave(true)} disabled={status.status === 'OFFERED'} accessibilityRole="button" className="items-center rounded-xl border border-white/20 py-3">
          <Text className="text-base font-semibold text-slate-200">{tr('queue.leave')}</Text>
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
