import { authErrorMessage, ErrorBox, passengerApi, PrimaryButton , Text } from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, TextInput, View } from 'react-native';
import { msg, useTl } from '../i18n';

const WORDS = ['', msg('Poor'), msg('Fair'), msg('Good'), msg('Very good'), msg('Excellent')];

/** Task 9.4: after the drop-off, 1 to 5 stars and an optional comment for the driver. */
export function RatingModal({ bookingId, driverName, visible, onClose }: { bookingId: string; driverName: string | null; visible: boolean; onClose: () => void }) {
  const tl = useTl();
  const queryClient = useQueryClient();
  const [stars, setStars] = useState(0);
  const [feedback, setFeedback] = useState('');

  const rate = useMutation({
    mutationFn: () => passengerApi.rate(bookingId, stars, feedback.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      onClose();
    },
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end bg-black/50">
        <View className="gap-4 rounded-t-3xl bg-surface p-5 pb-8" accessibilityViewIsModal>
          <View className="gap-1">
            <Text className="text-xl font-semibold text-ink" accessibilityRole="header">
              {driverName ? tl('How was your ride with {driverName}?', { driverName }) : tl('How was your ride?')}
            </Text>
            <Text className="text-sm text-ink-3">{tl('Your rating helps the TODA keep rides safe and friendly.')}</Text>
          </View>

          <View className="items-center gap-1">
            <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel={tl('Star rating')}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setStars(n)}
                  accessibilityRole="radio"
                  accessibilityLabel={n > 1 ? tl('{n} stars, {word}', { n, word: tl(WORDS[n]) }) : tl('1 star, {word}', { word: tl(WORDS[n]) })}
                  accessibilityState={{ checked: stars === n }}
                  aria-checked={stars === n}
                  hitSlop={4}
                  className="p-1"
                >
                  <Text className={`text-4xl ${n <= stars ? 'text-gold' : 'text-line-strong'}`}>★</Text>
                </Pressable>
              ))}
            </View>
            <Text className="h-5 text-sm font-medium text-ink-3">{stars ? tl(WORDS[stars]) : ''}</Text>
          </View>

          <TextInput
            value={feedback}
            onChangeText={setFeedback}
            placeholder={tl('Anything to tell the TODA? (optional)')}
            placeholderTextColor="#94A3B8"
            multiline
            maxLength={500}
            accessibilityLabel={tl('Comment for the TODA, optional')}
            className="min-h-20 rounded-xl border border-line-strong px-4 py-3 text-base text-ink"
            style={{ textAlignVertical: 'top' }}
          />

          <ErrorBox message={rate.error ? authErrorMessage(rate.error) : null} />
          <PrimaryButton tone="emerald" label={tl('Send rating')} busyLabel={tl('Sending')} onPress={() => rate.mutate()} disabled={stars === 0} busy={rate.isPending} />
          <Pressable onPress={onClose} accessibilityRole="button" className="items-center py-1">
            <Text className="text-sm font-semibold text-muted">{tl('Skip')}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
