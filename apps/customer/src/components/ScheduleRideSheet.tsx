import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, ErrorBox, PrimaryButton, scheduledRideApi, type ScheduledRideTrip } from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';
import { SafeAreaView } from 'react-native-safe-area-context';
import { msg, useTl } from '../i18n';

const DAY_NAMES = [msg('Mon'), msg('Tue'), msg('Wed'), msg('Thu'), msg('Fri'), msg('Sat'), msg('Sun')];
const MIN_LEAD_MINUTES = 30;

/** Minutes since midnight, rounded up to the next quarter hour. */
function defaultMinutes(): number {
  const d = new Date(Date.now() + 60 * 60_000);
  return Math.ceil((d.getHours() * 60 + d.getMinutes()) / 15) * 15;
}

/** Earlier than the minimum lead time from now. */
function isTooSoon(at: Date): boolean {
  return at.getTime() < Date.now() + MIN_LEAD_MINUTES * 60_000;
}

function timeLabel(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * Book a ride for later, or set a repeat ride (Phase 20). A driver of the TODA may accept it in
 * advance; 10 minutes before pickup it becomes a normal ride. For identity-verified passengers,
 * paid in cash. No date-picker dependency: days are chips and the time steps by 15 minutes.
 */
export function ScheduleRideSheet({ visible, trip, onClose }: { visible: boolean; trip: ScheduledRideTrip; onClose: () => void }) {
  const tl = useTl();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'once' | 'repeat'>('once');
  const [dayOffset, setDayOffset] = useState(0);
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const dayChoices = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return { offset: i, label: i === 0 ? tl('Today') : i === 1 ? tl('Tomorrow') : `${tl(DAY_NAMES[(d.getDay() + 6) % 7])} ${d.getDate()}` };
      }),
    [tl],
  );

  const pickupAt = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(Math.floor(minutes / 60) % 24, minutes % 60, 0, 0);
    return d;
  }, [dayOffset, minutes]);
  const tooSoon = mode === 'once' && isTooSoon(pickupAt);

  const save = useMutation({
    mutationFn: async () => {
      if (mode === 'once') return (await scheduledRideApi.book(trip, pickupAt)).message;
      const hhmm = `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
      return (await scheduledRideApi.repeat(trip, days, hhmm)).message;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-rides'] });
      onClose();
      router.push('/me/booked-rides');
    },
  });

  const step = (delta: number) => setMinutes((m) => (m + delta + 24 * 60) % (24 * 60));
  const chip = (on: boolean) => `rounded-full border px-3.5 py-2 ${on ? 'border-primary bg-primary' : 'border-line-strong bg-surface'}`;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-canvas" edges={['top', 'bottom']}>
        <View className="flex-row items-center gap-3 border-b border-line bg-surface px-4 py-3">
          <Text className="flex-1 font-jakarta-bold text-[18px] text-ink">{tl('Book for later')}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={tl('Close')} hitSlop={10}>
            <Ionicons name="close" size={24} className="text-ink-3" />
          </Pressable>
        </View>

        <ScrollView contentContainerClassName="gap-5 p-5">
          <View className="flex-row rounded-full bg-surface-3 p-1">
            {(['once', 'repeat'] as const).map((m) => (
              <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} className={`flex-1 items-center rounded-full py-2 ${mode === m ? 'bg-surface' : ''}`}>
                <Text className="font-jakarta-semibold text-[14px] text-ink">{m === 'once' ? tl('One time') : tl('Repeat')}</Text>
              </Pressable>
            ))}
          </View>

          {mode === 'once' ? (
            <View className="gap-2">
              <Text className="font-jakarta-bold text-[13px] uppercase tracking-wide text-muted">{tl('Day')}</Text>
              <View className="flex-row flex-wrap gap-2">
                {dayChoices.map((d) => (
                  <Pressable key={d.offset} onPress={() => setDayOffset(d.offset)} accessibilityRole="radio" accessibilityState={{ checked: dayOffset === d.offset }} className={chip(dayOffset === d.offset)}>
                    <Text className={`font-jakarta-semibold text-[14px] ${dayOffset === d.offset ? 'text-on-primary' : 'text-ink'}`}>{d.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View className="gap-2">
              <Text className="font-jakarta-bold text-[13px] uppercase tracking-wide text-muted">{tl('Every')}</Text>
              <View className="flex-row flex-wrap gap-2">
                {DAY_NAMES.map((n, i) => {
                  const iso = i + 1;
                  const on = days.includes(iso);
                  return (
                    <Pressable key={n} onPress={() => setDays((d) => (on ? d.filter((x) => x !== iso) : [...d, iso]))} accessibilityRole="checkbox" accessibilityState={{ checked: on }} className={chip(on)}>
                      <Text className={`font-jakarta-semibold text-[14px] ${on ? 'text-on-primary' : 'text-ink'}`}>{n}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text className="font-jakarta text-[13px] text-muted">{tl('Rides are booked 2 days ahead. Stop it any time from Booked rides.')}</Text>
            </View>
          )}

          <View className="gap-2">
            <Text className="font-jakarta-bold text-[13px] uppercase tracking-wide text-muted">{tl('Pickup time')}</Text>
            <View className="flex-row items-center justify-between rounded-2xl border border-line bg-surface p-3">
              <Pressable onPress={() => step(-60)} accessibilityRole="button" accessibilityLabel={tl('One hour earlier')} className="rounded-full bg-surface-3 px-3 py-2">
                <Text className="font-jakarta-bold text-ink">−1h</Text>
              </Pressable>
              <Pressable onPress={() => step(-15)} accessibilityRole="button" accessibilityLabel={tl('15 minutes earlier')} className="rounded-full bg-surface-3 px-3 py-2">
                <Text className="font-jakarta-bold text-ink">−15</Text>
              </Pressable>
              <Text className="font-jakarta-extrabold text-[26px] text-ink" accessibilityLiveRegion="polite">
                {timeLabel(minutes)}
              </Text>
              <Pressable onPress={() => step(15)} accessibilityRole="button" accessibilityLabel={tl('15 minutes later')} className="rounded-full bg-surface-3 px-3 py-2">
                <Text className="font-jakarta-bold text-ink">+15</Text>
              </Pressable>
              <Pressable onPress={() => step(60)} accessibilityRole="button" accessibilityLabel={tl('One hour later')} className="rounded-full bg-surface-3 px-3 py-2">
                <Text className="font-jakarta-bold text-ink">+1h</Text>
              </Pressable>
            </View>
            {tooSoon && <Text className="font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{tl('Pick a time at least {MIN_LEAD_MINUTES} minutes from now.', { MIN_LEAD_MINUTES })}</Text>}
          </View>

          <View className="gap-1 rounded-2xl bg-surface p-4">
            <Text className="font-jakarta text-[14px] text-ink-3">{tl('To {place}', { place: trip.dropoff_address ?? tl('your pinned drop-off') })}</Text>
            <Text className="font-jakarta text-[13px] text-muted">{tl('iRide, paid in cash. A driver of your TODA may accept it ahead. We remind you 30 minutes before, and your tricycle is found 10 minutes before.')}</Text>
          </View>

          <ErrorBox message={save.error ? authErrorMessage(save.error) : null} />
          <PrimaryButton tone="emerald"
            label={mode === 'once' ? tl('Book for {label} at {minutes}', { label: dayChoices[dayOffset].label.toLowerCase(), minutes: timeLabel(minutes) }) : tl('Repeat at {minutes}', { minutes: timeLabel(minutes) })}
            onPress={() => save.mutate()}
            busy={save.isPending}
            disabled={tooSoon || (mode === 'repeat' && days.length === 0)}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
