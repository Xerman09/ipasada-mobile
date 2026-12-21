import Ionicons from '@expo/vector-icons/Ionicons';
import { passengerApi, type RidePayment, Text } from '@itrike/shared';
import { useMutation } from '@tanstack/react-query';
import { Linking, Pressable, View } from 'react-native';

import { useT, useTl } from '../i18n';

const LABEL: Record<string, string> = { GCASH: 'GCash', MAYA: 'Maya', PITAKA: 'Pitaka' };
const peso = (n: number) => `₱${n.toFixed(2)}`;

/**
 * Phase 33.3: on an accepted GCash / Maya ride, the button that opens the checkout, then the
 * paid or refunded state. The ride screen refreshes every few seconds, so the state follows the
 * gateway's confirmation without the passenger doing anything. With a linked account (33.7)
 * there is no checkout page: the ride is charged from it.
 */
export function RidePaymentCard({ bookingId, payment }: { bookingId: string; payment: RidePayment }) {
  const t = useT();
  const tl = useTl();
  const method = LABEL[payment.method] ?? payment.method;
  const vars = { amount: peso(payment.amount), method };
  const open = useMutation({
    mutationFn: () => passengerApi.payment(bookingId),
    onSuccess: ({ checkout_url }) => {
      if (checkout_url) void Linking.openURL(checkout_url);
    },
  });

  if (payment.status === 'PAID' || payment.status === 'REFUNDED') {
    const refunded = payment.status === 'REFUNDED';
    return (
      <View className="flex-row items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3" accessible>
        <Ionicons name={refunded ? 'arrow-undo-outline' : 'checkmark-circle'} size={22} className={refunded ? 'text-ink-3' : 'text-success'} />
        <Text className="flex-1 text-sm font-semibold text-ink">
          {refunded ? t('ride.pay.refunded', { amount: peso(payment.refunded_amount || payment.amount), method }) : t('ride.pay.paid', vars)}
        </Text>
      </View>
    );
  }
  if (payment.status !== 'PENDING') return null;
  // Phase 45.5: Pitaka set the fare aside at booking; there is nothing left to do.
  if (payment.method === 'PITAKA') {
    return (
      <View className="flex-row items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3" accessible>
        <Ionicons name="wallet-outline" size={22} className="text-success" />
        <Text className="flex-1 text-sm font-semibold text-ink">{tl('{amount} is set aside in Pitaka. No cash needed.', vars)}</Text>
      </View>
    );
  }

  const note = open.isError ? t('ride.pay.error', { method }) : open.isSuccess && !open.data.checkout_url ? t('ride.pay.linked', { method }) : t('ride.pay.sub');
  return (
    <View className="gap-2 rounded-2xl border border-line-strong px-4 py-3">
      <Pressable
        onPress={() => open.mutate()}
        disabled={open.isPending}
        accessibilityRole="button"
        accessibilityState={{ busy: open.isPending }}
        className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 active:opacity-80"
      >
        <Ionicons name="wallet-outline" size={18} className="text-on-primary" />
        <Text className="text-base font-semibold text-on-primary">{t('ride.pay.title', vars)}</Text>
      </Pressable>
      <Text className="text-xs text-muted">{note}</Text>
    </View>
  );
}
