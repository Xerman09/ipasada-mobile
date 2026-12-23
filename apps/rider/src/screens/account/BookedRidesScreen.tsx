import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, type ScheduledRide, scheduledRideApi } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

import { Badge, Empty, Page, peso, Section } from '../../components/account/RiderUI';
import { PassengerCount } from '../../components/PassengerCount';
import { useT } from '../../i18n';

function when(iso: string, today: string, tomorrow: string): string {
  const d = new Date(iso);
  const now = new Date();
  const next = new Date();
  next.setDate(now.getDate() + 1);
  const day = d.toDateString() === now.toDateString() ? today : d.toDateString() === next.toDateString() ? tomorrow : d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });
  return `${day} · ${d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}`;
}

/**
 * Rides passengers booked ahead in the driver's TODA (next 2 days), and the ones this driver
 * accepted (Phase 20). An accepted ride comes to the driver 10 minutes before pickup.
 */
export function BookedRidesScreen() {
  const t = useT();
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ['driver-scheduled-rides'], queryFn: scheduledRideApi.forDriver, refetchInterval: 60_000 });
  const [note, setNote] = useState<string | null>(null);
  const done = (message: string) => {
    setNote(message);
    queryClient.invalidateQueries({ queryKey: ['driver-scheduled-rides'] });
  };
  const accept = useMutation({ mutationFn: (id: string) => scheduledRideApi.accept(id), onSuccess: (r) => done(r.message), onError: (e) => done(authErrorMessage(e)) });
  const release = useMutation({ mutationFn: (id: string) => scheduledRideApi.release(id), onSuccess: (r) => done(r.message), onError: (e) => done(authErrorMessage(e)) });

  if (list.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }
  const rides = list.data ?? [];
  const mine = rides.filter((r) => r.mine);
  const open = rides.filter((r) => !r.mine);

  const card = (r: ScheduledRide, i: number, all: ScheduledRide[]) => (
    <View key={r.id} className={`gap-2 px-4 py-3.5 ${i === all.length - 1 ? '' : 'border-b border-ink/10'}`}>
      <View className="flex-row items-start gap-3">
        <View className="flex-1">
          <Text className="font-jakarta-bold text-[16px] text-ink">{when(r.pickup_at, t('common.today'), t('booked.tomorrow'))}</Text>
          <Text className="font-jakarta text-[14px] text-ink-2" numberOfLines={1}>
            {r.passenger?.first_name} · {r.pickup.address ?? t('booked.pinned')}
          </Text>
          <Text className="font-jakarta text-[13px] text-muted" numberOfLines={1}>
            → {r.dropoff.address ?? t('booked.pinned')}
          </Text>
        </View>
        {r.estimated_fare !== null && <Text className="font-jakarta-bold text-[15px] text-ink">{peso(r.estimated_fare)}</Text>}
      </View>
      {r.pickup_note && <Text className="font-jakarta text-[13px] text-amber-700 dark:text-brand-amber">“{r.pickup_note}”</Text>}
      <View className="flex-row items-center gap-2">
        <PassengerCount count={r.passenger_count} />
        {r.has_baggage && <Badge label={t('booked.bags')} tone="amber" />}
        <View className="flex-1" />
        {r.mine ? (
          <Pressable onPress={() => release.mutate(r.id)} disabled={release.isPending} accessibilityRole="button" className="rounded-full border border-ink/20 px-4 py-2 active:bg-ink/10">
            <Text className="font-jakarta-semibold text-[14px] text-ink">{t('booked.release')}</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => accept.mutate(r.id)} disabled={accept.isPending} accessibilityRole="button" className="rounded-full bg-brand-amber px-4 py-2 active:opacity-80">
            <Text className="font-jakarta-bold text-[14px] text-brand-navy">{t('booked.accept')}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <Page>
      {note && (
        <Pressable onPress={() => setNote(null)} className="rounded-2xl bg-surface p-3" accessibilityRole="alert">
          <Text className="font-jakarta text-[14px] text-ink">{note}</Text>
        </Pressable>
      )}
      {rides.length === 0 ? (
        <Empty icon="calendar-outline" title={t('booked.empty.title')} body={t('booked.empty.body')} />
      ) : (
        <>
          {mine.length > 0 && <Section title={t('booked.mine')} footer={t('booked.mine.footer')}>{mine.map(card)}</Section>}
          {open.length > 0 && (
            <Section title={t('booked.open')} footer={t('booked.open.footer')}>
              {open.map(card)}
            </Section>
          )}
        </>
      )}
      <View className="flex-row items-start gap-2 px-1">
        <Ionicons name="information-circle-outline" size={16} className="text-muted" />
        <Text className="flex-1 font-jakarta text-[13px] leading-5 text-muted">{t('booked.info')}</Text>
      </View>
    </Page>
  );
}
