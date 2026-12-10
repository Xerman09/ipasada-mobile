import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, type RecurringRide, type ScheduledRide, scheduledRideApi } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text, useTheme } from '@itrike/shared';

import { AccountPage, Badge, ConfirmSheet, EmptyState, Section } from '../../components/account/AccountUI';
import { tlNow, useTl } from '../../i18n';

function when(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const day = d.toDateString() === today.toDateString() ? tlNow('Today') : d.toDateString() === tomorrow.toDateString() ? tlNow('Tomorrow') : d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });
  return `${day} · ${d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}`;
}

function RideRow({ ride, last, onCancel, onOpen }: { ride: ScheduledRide; last: boolean; onCancel: () => void; onOpen: () => void }) {
  const tl = useTl();
  const badge =
    ride.status === 'DISPATCHED'
      ? { label: tl('Started'), tone: 'emerald' as const }
      : ride.status === 'MISSED'
        ? { label: tl('No tricycle was free'), tone: 'crimson' as const }
        : ride.accepted
          ? { label: tl('Driver ready'), tone: 'emerald' as const }
          : { label: tl('Booked'), tone: 'amber' as const };
  return (
    <View className={`gap-2 px-4 py-3.5 ${last ? '' : 'border-b border-line-soft'}`}>
      <View className="flex-row items-start gap-3">
        <View className="flex-1">
          <Text className="font-jakarta-bold text-[16px] text-ink">{when(ride.pickup_at)}</Text>
          <Text className="font-jakarta text-[14px] text-ink-3" numberOfLines={1}>
            {tl('To {place}', { place: ride.dropoff.address ?? tl('pinned drop-off') })}
          </Text>
        </View>
        <Badge label={badge.label} tone={badge.tone} />
      </View>
      {ride.driver && (
        <Text className="font-jakarta text-[13px] text-ink-3">
          {tl('{driver} will pick you up.', {
            driver: [ride.driver.first_name, ride.driver.body_number ? tl('body no. {body_number}', { body_number: ride.driver.body_number }) : null, ride.driver.plate_number]
              .filter(Boolean)
              .join(' · '),
          })}
        </Text>
      )}
      <View className="flex-row items-center gap-4">
        {ride.estimated_fare !== null && <Text className="font-jakarta text-[13px] text-muted">{tl('About ₱{estimated_fare} · cash', { estimated_fare: ride.estimated_fare.toFixed(0) })}</Text>}
        {ride.repeats && <Text className="font-jakarta text-[13px] text-muted">{tl('Repeat ride')}</Text>}
        <View className="flex-1" />
        {ride.status === 'SCHEDULED' && (
          <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
            <Text className="font-jakarta-semibold text-[14px] text-brand-crimson dark:text-red-400">{tl('Cancel')}</Text>
          </Pressable>
        )}
        {ride.status === 'DISPATCHED' && ride.booking_id && (
          <Pressable onPress={onOpen} accessibilityRole="button" hitSlop={8}>
            <Text className="font-jakarta-semibold text-[14px] text-ink">{tl('View ride ›')}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Account → Booked rides: rides booked for later, and repeat rides (Phase 20). */
export function BookedRidesScreen() {
  const tl = useTl();
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ['scheduled-rides'], queryFn: scheduledRideApi.mine, refetchInterval: 60_000 });
  const [cancelling, setCancelling] = useState<ScheduledRide | null>(null);
  const [stopping, setStopping] = useState<RecurringRide | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const refresh = (message: string) => {
    setNote(message);
    queryClient.invalidateQueries({ queryKey: ['scheduled-rides'] });
  };
  const cancel = useMutation({ mutationFn: (id: string) => scheduledRideApi.cancel(id), onSuccess: (r) => { setCancelling(null); refresh(r.message); }, onError: (e) => { setCancelling(null); setNote(authErrorMessage(e)); } });
  const stop = useMutation({ mutationFn: (id: string) => scheduledRideApi.stopRepeat(id), onSuccess: (r) => { setStopping(null); refresh(r.message); }, onError: (e) => { setStopping(null); setNote(authErrorMessage(e)); } });

  if (list.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  const rides = list.data?.rides ?? [];
  const repeats = list.data?.repeats ?? [];

  return (
    <AccountPage>
      {note && (
        <Pressable onPress={() => setNote(null)} className="rounded-2xl bg-surface-3 p-3" accessibilityRole="alert">
          <Text className="font-jakarta text-[14px] text-ink">{note}</Text>
        </Pressable>
      )}

      {rides.length === 0 && repeats.length === 0 ? (
        <EmptyState icon="calendar-outline" title={tl('No booked rides')} body={tl('On the fare screen, tap “Book for later or repeat” to book a ride ahead, or set one for school or work days.')} action={{ label: tl('Book a ride'), onPress: () => router.navigate('/') }} />
      ) : (
        <>
          {rides.length > 0 && (
            <Section title={tl('Upcoming')} footer={tl('We remind you 30 minutes before. Your tricycle is found 10 minutes before pickup.')}>
              {rides.map((r, i) => (
                <RideRow key={r.id} ride={r} last={i === rides.length - 1} onCancel={() => setCancelling(r)} onOpen={() => router.push({ pathname: '/booking/[id]', params: { id: r.booking_id! } })} />
              ))}
            </Section>
          )}
          {repeats.length > 0 && (
            <Section title={tl('Repeat rides')}>
              {repeats.map((r, i) => (
                <View key={r.id} className={`flex-row items-center gap-3 px-4 py-3.5 ${i === repeats.length - 1 ? '' : 'border-b border-line-soft'}`}>
                  <Ionicons name="repeat" size={20} className="text-ink" />
                  <View className="flex-1">
                    <Text className="font-jakarta-bold text-[15px] text-ink">
                      {r.days_label} · {r.pickup_time}
                    </Text>
                    <Text className="font-jakarta text-[13px] text-ink-3" numberOfLines={1}>
                      {tl('To {place}', { place: r.dropoff.address ?? tl('pinned drop-off') })}
                    </Text>
                  </View>
                  <Pressable onPress={() => setStopping(r)} accessibilityRole="button" hitSlop={8}>
                    <Text className="font-jakarta-semibold text-[14px] text-brand-crimson dark:text-red-400">{tl('Stop')}</Text>
                  </Pressable>
                </View>
              ))}
            </Section>
          )}
        </>
      )}

      <ConfirmSheet
        visible={!!cancelling}
        title={tl('Cancel this booked ride?')}
        body={cancelling?.accepted ? tl('The driver who accepted it will be told.') : undefined}
        confirmLabel={tl('Cancel ride')}
        cancelLabel={tl('Keep it')}
        destructive
        busy={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling.id)}
        onCancel={() => setCancelling(null)}
      />
      <ConfirmSheet
        visible={!!stopping}
        title={tl('Stop this repeat ride?')}
        body={tl('Its upcoming booked rides are cancelled too.')}
        confirmLabel={tl('Stop repeat')}
        cancelLabel={tl('Keep it')}
        destructive
        busy={stop.isPending}
        onConfirm={() => stopping && stop.mutate(stopping.id)}
        onCancel={() => setStopping(null)}
      />
    </AccountPage>
  );
}
