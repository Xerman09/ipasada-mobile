import { driverApi, LiveBadge, useAuthStore, useChannel } from '@itrike/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Switch, Text, View } from 'react-native';

/** Rider home: wallet, shift switch and live queue position. */
export function DashboardScreen() {
  const user = useAuthStore((s) => s.user)!;
  const queryClient = useQueryClient();
  const [onShift, setOnShift] = useState(false);

  const wallet = useQuery({ queryKey: ['wallet'], queryFn: driverApi.wallet });
  const queue = useQuery({ queryKey: ['queue-status'], queryFn: driverApi.queueStatus, refetchInterval: 30_000 });

  // Live: the line at my terminal changed, or I was offered a ride.
  useChannel(queue.data?.terminal ? `terminal.${queue.data.terminal.id}` : null, 'TerminalQueueUpdated', () => {
    queryClient.invalidateQueries({ queryKey: ['queue-status'] });
  });
  useChannel(`driver.${user.id}`, 'DispatchOfferSent', () => {
    queryClient.invalidateQueries({ queryKey: ['queue-status'] });
  });

  const refreshing = wallet.isRefetching || queue.isRefetching;
  const refresh = () => {
    wallet.refetch();
    queue.refetch();
  };

  const balance = wallet.data?.balance ?? 0;
  const status = queue.data;
  // A driver already in a terminal queue is on shift, whatever the switch was left at.
  const shiftOn = onShift || !!status?.in_queue;

  return (
    <ScrollView
      className="flex-1 bg-brand-slate"
      contentContainerClassName="gap-4 p-4"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#F59E0B" />}
    >
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xl font-semibold text-white">Hi {user.full_name?.split(' ')[0] ?? 'there'}</Text>
          <LiveBadge />
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-sm font-medium text-slate-300">{shiftOn ? 'On shift' : 'Off shift'}</Text>
          <Switch
            value={shiftOn}
            onValueChange={setOnShift}
            trackColor={{ false: '#475569', true: '#10B981' }}
            thumbColor="#FFFFFF"
            accessibilityLabel="Shift toggle"
          />
        </View>
      </View>

      <View className="rounded-2xl border border-white/10 bg-brand-navy p-4">
        <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400">Credit wallet</Text>
        {wallet.isLoading ? (
          <ActivityIndicator className="mt-3 self-start" color="#F59E0B" />
        ) : wallet.isError ? (
          <Text className="mt-2 text-sm text-red-300">Could not load your wallet. Pull down to retry.</Text>
        ) : (
          <>
            <Text className={`mt-2 text-4xl font-semibold ${balance < 0 ? 'text-red-400' : 'text-white'}`}>₱{balance.toFixed(2)}</Text>
            {wallet.data?.is_locked ? (
              <Text className="mt-1 text-sm text-red-300">{wallet.data.message ?? 'Top up to join a queue again.'}</Text>
            ) : (
              <Text className="mt-1 text-sm text-slate-400">10% commission is taken from here after each trip.</Text>
            )}
          </>
        )}
      </View>

      <View className="rounded-2xl border border-white/10 bg-brand-navy p-4">
        <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400">Terminal queue</Text>
        {queue.isLoading ? (
          <ActivityIndicator className="mt-3 self-start" color="#F59E0B" />
        ) : status?.in_queue ? (
          <>
            <Text className="mt-2 text-5xl font-semibold text-brand-amber">#{status.position}</Text>
            <Text className="mt-1 text-sm text-slate-300">
              {status.status === 'OFFERED'
                ? 'You have a ride offer. Answer it now.'
                : `${status.terminal?.name} · ${status.drivers_ahead} ahead · about ${status.estimated_wait_minutes} min`}
            </Text>
          </>
        ) : (
          <Text className="mt-2 text-base text-slate-300">
            {shiftOn ? 'Go to your terminal and take a pre-shift selfie to join the line.' : 'Turn on your shift to join your terminal queue.'}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}
