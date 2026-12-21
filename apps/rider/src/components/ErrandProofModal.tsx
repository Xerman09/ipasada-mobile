import Ionicons from '@expo/vector-icons/Ionicons';
import { type DriverTripBooking, type PhotoSource } from '@itrike/shared';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '@itrike/shared';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTl } from '../i18n';
import { submit } from '../services/offlineQueue';

const peso = (n: number) => `₱${n.toFixed(2)}`;

/**
 * Phase 24: the proof for a pabili or padala. At pickup, a photo of the parcel (or of the items
 * with the receipt) and, for pabili, what the items cost. At delivery, a photo of the handover.
 * Phase 40.1: without signal the photo is saved on the phone and sent later (offlineQueue).
 * Phase 38.1: a padala's delivery also needs the 4-digit code the receiver got by text.
 */
export function ErrandProofModal({
  tripId,
  booking,
  stage,
  onDone,
  onClose,
}: {
  tripId: string;
  booking: DriverTripBooking;
  stage: 'pickup' | 'delivery';
  onDone: (note: string) => void;
  onClose: () => void;
}) {
  const tl = useTl();
  const errand = booking.errand!;
  const pabili = errand.kind === 'PABILI';
  const [photo, setPhoto] = useState<PhotoSource | null>(null);
  const [cost, setCost] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const itemCost = Number(cost.replace(/[^0-9.]/g, ''));
  const needsCost = pabili && stage === 'pickup';
  const overBudget = needsCost && errand.budget != null && itemCost > errand.budget;
  const needsCode = stage === 'delivery' && !!errand.needs_delivery_code;
  const ready =
    !!photo && (!needsCost || (cost.trim() !== '' && Number.isFinite(itemCost) && !overBudget)) && (!needsCode || /^\d{4}$/.test(code));

  const pick = async (source: 'camera' | 'library') => {
    setError(null);
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) {
        const a = result.assets[0];
        setPhoto({ uri: a.uri, name: a.fileName ?? undefined, mimeType: a.mimeType ?? undefined, file: a.file });
      }
    } catch {
      setError('Could not open the camera. Choose a photo from your gallery instead.');
    }
  };

  const send = async () => {
    if (!photo) return;
    setBusy(true);
    setError(null);
    const r =
      stage === 'pickup'
        ? await submit({ kind: 'errand-pickup', tripId, bookingId: booking.id, photo, itemCost: needsCost ? itemCost : undefined })
        : await submit({ kind: 'dropoff', tripId, bookingId: booking.id, photo, deliveryCode: needsCode ? code : undefined });
    setBusy(false);
    if (r.status === 'rejected') return setError(r.message);

    const saved = r.status === 'queued' ? ` ${tl('No signal: saved on this phone, it sends by itself later.')}` : '';
    if (stage === 'pickup') {
      onDone((pabili ? `Items bought for ${peso(itemCost)}. Bring them to ${booking.passenger.name}.` : 'Parcel picked up. Head to the drop-off.') + saved);
    } else {
      const res = r.status === 'sent' ? (r.data as { amount_due?: number; fare?: number } | null) : null;
      const due = res?.amount_due ?? res?.fare ?? errand.amount_due ?? booking.fare;
      if (due <= 0) return onDone(tl('Delivered. Paid in the app: collect nothing.') + saved);
      onDone((pabili ? `Delivered. Collect ${peso(due)} (fare and items).` : `Delivered. Collect ${peso(due)}.`) + saved);
    }
  };

  const title =
    stage === 'pickup' ? (pabili ? 'Items bought' : 'Parcel picked up') : pabili ? 'Items delivered' : 'Parcel delivered';
  const hint =
    stage === 'pickup'
      ? pabili
        ? 'Take one photo of the items with the receipt, then enter the total on the receipt.'
        : 'Take a photo of the parcel as you receive it.'
      : `Take a photo of the ${pabili ? 'items' : 'parcel'} with the person receiving ${pabili ? 'them' : 'it'}.`;

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
        <ScrollView contentContainerClassName="gap-5 p-5" keyboardShouldPersistTaps="handled" accessibilityViewIsModal>
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 gap-1">
              <Text className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-brand-amber" accessibilityRole="header">
                {pabili ? tl('Pabili · proof') : tl('Padala · proof')}
              </Text>
              <Text className="text-2xl font-semibold text-ink">{title}</Text>
              <Text className="text-sm text-ink-2">{hint}</Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={tl('Close')} hitSlop={12} className="rounded-full p-1 active:bg-ink/10">
              <Ionicons name="close" size={26} className="text-ink" />
            </Pressable>
          </View>

          {errand.items && (
            <View className="gap-1 rounded-xl bg-ink/10 p-3">
              <Text className="text-xs font-semibold uppercase tracking-wide text-ink-2">{pabili ? tl('To buy') : tl('Parcel')}</Text>
              <Text className="text-base text-ink">{errand.items}</Text>
              {pabili && errand.budget != null && <Text className="text-sm text-amber-700 dark:text-brand-amber">{tl('Budget up to {budget}', { budget: peso(errand.budget) })}</Text>}
            </View>
          )}

          {photo ? (
            <View className="gap-2">
              <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: 1.3, borderRadius: 12 }} resizeMode="cover" accessibilityLabel={tl('Your proof photo')} />
              <Pressable onPress={() => void pick('camera')} accessibilityRole="button" className="items-center rounded-xl border border-ink/20 py-3 active:bg-ink/10">
                <Text className="text-base font-semibold text-ink">{tl('Retake photo')}</Text>
              </Pressable>
            </View>
          ) : (
            <View className="flex-row gap-2">
              <Pressable onPress={() => void pick('camera')} accessibilityRole="button" className="flex-1 items-center gap-1 rounded-xl bg-brand-amber py-4 active:opacity-80">
                <Ionicons name="camera" size={22} color="#0F172A" />
                <Text className="text-base font-semibold text-brand-navy">{tl('Take photo')}</Text>
              </Pressable>
              <Pressable onPress={() => void pick('library')} accessibilityRole="button" className="flex-1 items-center gap-1 rounded-xl border border-ink/20 py-4 active:bg-ink/10">
                <Ionicons name="images-outline" size={22} className="text-ink" />
                <Text className="text-base font-semibold text-ink">{tl('From gallery')}</Text>
              </Pressable>
            </View>
          )}

          {needsCost && (
            <View className="gap-1.5">
              <Text className="text-sm font-medium text-ink">{tl('Total on the receipt (₱)')}</Text>
              <TextInput
                value={cost}
                onChangeText={setCost}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="#94A3B8"
                accessibilityLabel={tl('Total on the receipt in pesos')}
                className="rounded-xl border border-ink/20 bg-ink/5 px-4 py-3 text-lg text-ink"
              />
              {overBudget && (
                <Text className="text-sm text-red-700 dark:text-red-200">{tl('More than the budget of {budget}. Message the passenger before buying.', { budget: peso(errand.budget!) })}</Text>
              )}
            </View>
          )}

          {needsCode && (
            <View className="gap-1.5">
              <Text className="text-sm font-medium text-ink">{tl('Delivery code from the receiver')}</Text>
              <TextInput
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 4))}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="0000"
                placeholderTextColor="#94A3B8"
                accessibilityLabel={tl('4-digit delivery code from the receiver')}
                className="rounded-xl border border-ink/20 bg-ink/5 px-4 py-3 text-center text-2xl tracking-[8px] text-ink"
              />
              <Text className="text-xs text-muted">{tl('The receiver got it by text. If they did not, the sender can read it from their app.')}</Text>
            </View>
          )}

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
            {busy ? <ActivityIndicator color="#0F172A" /> : <Text className="text-base font-semibold text-brand-navy">{tl('Send proof')}</Text>}
          </Pressable>
          <Text className="text-center text-xs text-muted">{tl('Without signal, the photo is saved on this phone and sent later. Photos are kept private for disputes.')}</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
