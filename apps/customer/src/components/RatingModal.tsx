import { authErrorMessage, ErrorBox, passengerApi, PrimaryButton , Text } from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, TextInput, View } from 'react-native';

const WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** Task 9.4: after the drop-off, 1 to 5 stars and an optional comment for the driver. */
export function RatingModal({ bookingId, driverName, visible, onClose }: { bookingId: string; driverName: string | null; visible: boolean; onClose: () => void }) {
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
        <View className="gap-4 rounded-t-3xl bg-white p-5 pb-8" accessibilityViewIsModal>
          <View className="gap-1">
            <Text className="text-xl font-semibold text-brand-navy" accessibilityRole="header">
              How was your ride{driverName ? ` with ${driverName}` : ''}?
            </Text>
            <Text className="text-sm text-slate-600">Your rating helps the TODA keep rides safe and friendly.</Text>
          </View>

          <View className="items-center gap-1">
            <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel="Star rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setStars(n)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${n} star${n > 1 ? 's' : ''}, ${WORDS[n]}`}
                  accessibilityState={{ checked: stars === n }}
                  aria-checked={stars === n}
                  hitSlop={4}
                  className="p-1"
                >
                  <Text className={`text-4xl ${n <= stars ? 'text-brand-amber' : 'text-slate-300'}`}>★</Text>
                </Pressable>
              ))}
            </View>
            <Text className="h-5 text-sm font-medium text-slate-600">{WORDS[stars]}</Text>
          </View>

          <TextInput
            value={feedback}
            onChangeText={setFeedback}
            placeholder="Anything to tell the TODA? (optional)"
            placeholderTextColor="#94A3B8"
            multiline
            maxLength={500}
            accessibilityLabel="Comment for the TODA, optional"
            className="min-h-20 rounded-xl border border-slate-300 px-4 py-3 text-base text-brand-navy"
            style={{ textAlignVertical: 'top' }}
          />

          <ErrorBox message={rate.error ? authErrorMessage(rate.error) : null} />
          <PrimaryButton label="Send rating" busyLabel="Sending" onPress={() => rate.mutate()} disabled={stars === 0} busy={rate.isPending} />
          <Pressable onPress={onClose} accessibilityRole="button" className="items-center py-1">
            <Text className="text-sm font-semibold text-slate-500">Skip</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
