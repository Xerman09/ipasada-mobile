import { authErrorMessage, ErrorBox, type Errand, type ItemRefundReason, passengerApi, PrimaryButton, Text } from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { msg, useTl } from '../i18n';

const peso = (n: number) => `₱${n.toFixed(2)}`;

const REASONS: { value: ItemRefundReason; label: string }[] = [
  { value: 'WRONG_ITEMS', label: msg('Wrong items') },
  { value: 'MISSING_ITEMS', label: msg('Some items missing') },
  { value: 'DAMAGED', label: msg('Items damaged') },
  { value: 'NOT_DELIVERED', label: msg('Not delivered') },
];

const STATUS: Record<string, string> = {
  PENDING: msg('Waiting for review'),
  APPROVED: msg('Approved, being paid back'),
  REFUNDED: msg('Refunded'),
  DECLINED: msg('Declined'),
};

/**
 * Phase 38.2: after a pabili, the passenger can ask for the item cost back within 3 days (wrong,
 * missing, damaged or not delivered). An admin checks the photos; the money is sent back by GCash
 * or cash. Shows the request's status once asked.
 */
export function ItemRefundCard({ bookingId, errand }: { bookingId: string; errand: Errand }) {
  const tl = useTl();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ItemRefundReason | null>(null);
  const [amount, setAmount] = useState(errand.item_cost != null ? String(errand.item_cost) : '');
  const [note, setNote] = useState('');

  const cost = errand.item_cost ?? 0;
  const value = Number(amount.replace(/[^0-9.]/g, ''));
  const amountOk = Number.isFinite(value) && value >= 1 && value <= cost;
  const ready = !!reason && amountOk && note.trim().length >= 10;

  const ask = useMutation({
    mutationFn: () => passengerApi.askItemRefund(bookingId, { reason: reason!, amount: value, note: note.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      queryClient.invalidateQueries({ queryKey: ['ride-history'] });
      setOpen(false);
    },
  });

  const refund = errand.item_refund;
  if (refund) {
    return (
      <View className="gap-1 rounded-2xl border border-line-soft bg-surface p-4" accessibilityLiveRegion="polite">
        <Text className="font-jakarta-semibold text-[15px] text-ink">{tl('Item refund · {status}', { status: tl(STATUS[refund.status] ?? refund.status) })}</Text>
        <Text className="text-sm text-ink-2">{tl('{amount} for: {reason}', { amount: peso(refund.amount), reason: tl(REASONS.find((r) => r.value === refund.reason)?.label ?? refund.reason_label) })}</Text>
        {refund.status === 'PENDING' && <Text className="text-xs text-muted">{tl('We check the photos and tell you within 2 days.')}</Text>}
        {refund.decision_note && <Text className="text-sm text-ink-3">{refund.decision_note}</Text>}
      </View>
    );
  }
  if (!errand.can_ask_refund) return null;

  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" className="items-center rounded-2xl border border-line-strong py-3 active:bg-surface-2">
        <Text className="font-jakarta-semibold text-[15px] text-ink">{tl('Problem with the items?')}</Text>
        <Text className="text-xs text-muted">{tl('Ask for the item cost back within 3 days')}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end bg-black/50">
          <ScrollView className="max-h-[90%] rounded-t-3xl bg-surface" contentContainerClassName="gap-4 p-5 pb-8" keyboardShouldPersistTaps="handled" accessibilityViewIsModal>
            <View className="gap-1">
              <Text className="text-xl font-semibold text-ink" accessibilityRole="header">
                {tl('Problem with your pabili')}
              </Text>
              <Text className="text-sm text-ink-3">{tl('We check the receipt and delivery photos. If approved, the money is sent back to you by GCash or cash.')}</Text>
            </View>

            <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel={tl('What went wrong')}>
              {REASONS.map((r) => (
                <Pressable
                  key={r.value}
                  onPress={() => setReason(r.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: reason === r.value }}
                  aria-checked={reason === r.value}
                  className={`rounded-full border px-4 py-2 ${reason === r.value ? 'border-primary bg-primary/10' : 'border-line-strong'}`}
                >
                  <Text className="text-sm font-medium text-ink">{tl(r.label)}</Text>
                </Pressable>
              ))}
            </View>

            <View className="gap-1.5">
              <Text className="text-sm font-medium text-ink">{tl('Amount to refund (up to {cost})', { cost: peso(cost) })}</Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholderTextColor="#94A3B8"
                accessibilityLabel={tl('Amount to refund in pesos')}
                className="rounded-xl border border-line-strong px-4 py-3 text-base text-ink"
              />
            </View>

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={tl('What was wrong? (at least 10 characters)')}
              placeholderTextColor="#94A3B8"
              multiline
              maxLength={500}
              accessibilityLabel={tl('What was wrong with the items')}
              className="min-h-20 rounded-xl border border-line-strong px-4 py-3 text-base text-ink"
              style={{ textAlignVertical: 'top' }}
            />

            <ErrorBox message={ask.error ? authErrorMessage(ask.error) : null} />
            <PrimaryButton label={tl('Send request')} busyLabel={tl('Sending')} onPress={() => ask.mutate()} disabled={!ready} busy={ask.isPending} />
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button" className="items-center py-1">
              <Text className="text-sm font-semibold text-muted">{tl('Cancel')}</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
