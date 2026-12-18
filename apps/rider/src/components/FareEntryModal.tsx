import Ionicons from '@expo/vector-icons/Ionicons';
import { driverApi, type DriverTripBooking, Text } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTl } from '../i18n';
import { submit } from '../services/offlineQueue';

const peso = (n: number) => `₱${n.toFixed(0)}`;

/**
 * Phase 39.4: a rider who booked by text to a place iPasada does not know. At drop-off the driver
 * enters the fare, up to the ordinance fare for the distance driven (the server checks it again).
 * Without signal the fare is saved with the drop-off and checked when it sends.
 */
export function FareEntryModal({
  tripId,
  booking,
  onDone,
  onClose,
}: {
  tripId: string;
  booking: DriverTripBooking;
  onDone: (note: string) => void;
  onClose: () => void;
}) {
  const tl = useTl();
  const limit = useQuery({ queryKey: ['fare-limit', booking.id], queryFn: () => driverApi.fareLimit(booking.id), retry: false });
  const [fare, setFare] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const value = Number(fare.replace(/[^\d.]/g, ''));
  const max = limit.data?.max;
  const over = max != null && value > max;
  const ready = fare.trim() !== '' && Number.isFinite(value) && value > 0 && !over;

  const send = async () => {
    setBusy(true);
    setError(null);
    const r = await submit({ kind: 'dropoff', tripId, bookingId: booking.id, fare: value });
    setBusy(false);
    if (r.status === 'rejected') return setError(r.message);
    const saved = r.status === 'queued' ? ` ${tl('No signal: saved on this phone, it sends by itself later.')}` : '';
    onDone(tl('Collect {fare} from {name}. They get the fare by text.', { fare: peso(value), name: booking.passenger.name }) + saved);
  };

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
        <ScrollView contentContainerClassName="gap-5 p-5" keyboardShouldPersistTaps="handled" accessibilityViewIsModal>
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 gap-1">
              <Text className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-brand-amber" accessibilityRole="header">
                {tl('Booked by text')}
              </Text>
              <Text className="text-2xl font-semibold text-ink">{tl('Enter the fare')}</Text>
              <Text className="text-sm text-ink-2">{tl('{name} booked by text to a place the app does not know. Charge by the distance you drove.', { name: booking.passenger.name })}</Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={tl('Close')} hitSlop={12} className="rounded-full p-1 active:bg-ink/10">
              <Ionicons name="close" size={26} className="text-ink" />
            </Pressable>
          </View>

          <View className="gap-1 rounded-xl bg-ink/10 p-3">
            {limit.isLoading ? (
              <ActivityIndicator />
            ) : limit.data ? (
              <>
                <Text className="text-xs font-semibold uppercase tracking-wide text-ink-2">{tl('Most you can charge')}</Text>
                <Text className="text-2xl font-semibold text-ink">{peso(limit.data.max)}</Text>
                <Text className="text-sm text-ink-2">{tl('{km} km, by the town fare ordinance.', { km: limit.data.distance_km })}</Text>
              </>
            ) : (
              <Text className="text-sm text-ink-2">{tl('No signal to check the most you can charge. Charge the ordinance fare; it is checked when the drop-off sends.')}</Text>
            )}
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-ink">{tl('Fare (₱)')}</Text>
            <TextInput
              value={fare}
              onChangeText={(v) => setFare(v.replace(/[^\d.]/g, '').slice(0, 7))}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#94A3B8"
              accessibilityLabel={tl('Fare in pesos')}
              className="rounded-xl border border-ink/20 bg-ink/5 px-4 py-3 text-lg text-ink"
            />
            {over && <Text className="text-sm text-red-700 dark:text-red-200">{tl('More than the most allowed, {max}.', { max: peso(max!) })}</Text>}
          </View>

          {error && (
            <Text className="text-sm text-red-700 dark:text-red-200" accessibilityRole="alert">
              {error}
            </Text>
          )}

          <Pressable
            onPress={send}
            disabled={!ready || busy}
            accessibilityRole="button"
            accessibilityState={{ disabled: !ready || busy }}
            className={`items-center rounded-xl py-4 ${ready && !busy ? 'bg-brand-amber' : 'bg-brand-amber/40'} active:opacity-80`}
          >
            {busy ? <ActivityIndicator color="#0F172A" /> : <Text className="text-base font-semibold text-brand-navy">{tl('Drop off and charge')}</Text>}
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
