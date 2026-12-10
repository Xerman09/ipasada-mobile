import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { SubmitResult } from '../services/offlineQueue';
import { useTl } from '../i18n';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'] as const;

/**
 * Task 9.6: the driver types the 4-digit boarding PIN the passenger reads out from their
 * app. Nobody boards without it (anti-prank). It sends on the fourth digit. Offline, the
 * PIN is saved and checked as soon as the phone is back online.
 */
export function PinVerificationModal({
  passengerName,
  onSubmit,
  onDone,
  onClose,
}: {
  passengerName: string;
  onSubmit: (pin: string) => Promise<SubmitResult>;
  /** Called once the PIN is accepted (or saved offline), with a note for the trip screen. */
  onDone: (note: string) => void;
  onClose: () => void;
}) {
  const tl = useTl();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = async (value: string) => {
    setBusy(true);
    setError(null);
    const result = await onSubmit(value);
    setBusy(false);
    if (result.status === 'sent') onDone(`PIN confirmed. ${passengerName} is on board.`);
    else if (result.status === 'queued') onDone(`No connection. The PIN is saved and will be checked when you are back online. You can start driving.`);
    else {
      setError(result.message);
      setPin('');
    }
  };

  const press = (key: (typeof KEYS)[number]) => {
    if (busy) return;
    if (key === 'clear') return setPin('');
    if (key === 'back') return setPin((p) => p.slice(0, -1));
    if (pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    setError(null);
    if (next.length === 4) void check(next);
  };

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
        <View className="flex-1 gap-6 p-5" accessibilityViewIsModal>
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 gap-1">
              <Text className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-brand-amber" accessibilityRole="header">{tl('Boarding PIN')}</Text>
              <Text className="text-2xl font-semibold text-ink">{tl('Ask {passengerName} for their PIN', { passengerName })}</Text>
              <Text className="text-sm text-ink-2">{tl('It is the 4-digit code on their iPasada screen. Do not start the trip without it.')}</Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={tl('Close')} className="rounded-xl border border-ink/20 px-3 py-2">
              <Text className="text-sm font-semibold text-ink">{tl('Close')}</Text>
            </Pressable>
          </View>

          <View className="flex-row justify-center gap-3" accessible accessibilityLabel={tl('{pin} of 4 digits entered', { pin: pin.length })}>
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                className={`h-16 w-14 items-center justify-center rounded-2xl border-2 ${error ? 'border-brand-crimson' : i < pin.length ? 'border-brand-amber' : 'border-ink/20'}`}
              >
                <Text className="text-3xl font-semibold text-ink">{pin[i] ?? ''}</Text>
              </View>
            ))}
          </View>

          <View className="min-h-12 items-center justify-center">
            {busy ? (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator color="#F59E0B" />
                <Text className="text-sm text-ink-2">{tl('Checking the PIN…')}</Text>
              </View>
            ) : error ? (
              <Text className="text-center text-sm font-medium text-red-600 dark:text-red-300" accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
          </View>

          <View className="mt-auto flex-row flex-wrap justify-between gap-y-3">
            {KEYS.map((key) => (
              <Pressable
                key={key}
                onPress={() => press(key)}
                testID={`pin-key-${key}`}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={key === 'clear' ? tl('Clear') : key === 'back' ? tl('Delete last digit') : key}
                className={`h-16 w-[31%] items-center justify-center rounded-2xl ${key === 'clear' || key === 'back' ? 'bg-transparent' : 'bg-ink/10'} active:bg-ink/20`}
              >
                <Text className={key === 'clear' || key === 'back' ? 'text-base font-semibold text-ink-2' : 'text-3xl font-semibold text-ink'}>
                  {key === 'clear' ? tl('Clear') : key === 'back' ? '⌫' : key}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
