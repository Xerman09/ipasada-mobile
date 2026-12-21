import type { PaymentMethod, UpgradeOption, UpgradeTrigger } from '@itrike/shared';
import { Modal, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';
import { useTl } from '../i18n';

/**
 * Task 5.4 / 9.3: shown when the pickup's risk check needs more than a Tier 1 cash ride.
 * The passenger can verify their identity (Tier 2 eKYC) or pay ahead with GCash, Maya or Pitaka.
 */
export function Tier2KycPromptModal({
  visible,
  triggers,
  options,
  onVerify,
  onPayAhead,
  onClose,
}: {
  visible: boolean;
  triggers: UpgradeTrigger[];
  options: UpgradeOption[];
  onVerify: () => void;
  onPayAhead: (method: PaymentMethod) => void;
  onClose: () => void;
}) {
  const tl = useTl();
  const canVerify = options.some((o) => o.action === 'COMPLETE_TIER_2_KYC');
  const payMethods = options.find((o) => o.action === 'SWITCH_TO_DIGITAL_PREPAYMENT')?.payment_methods ?? [];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <View className="gap-4 rounded-t-3xl bg-surface p-5 pb-8" accessibilityViewIsModal>
          <View className="gap-1">
            <Text className="text-xl font-semibold text-ink" accessibilityRole="header">{tl('One more step for this ride')}</Text>
            <Text className="text-sm text-ink-3">{tl('To keep drivers safe, this ride needs a verified passenger or payment ahead of time.')}</Text>
          </View>

          {triggers.length > 0 && (
            <View className="gap-1 rounded-xl bg-surface-3 p-3">
              <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{tl('Why')}</Text>
              {triggers.map((t) => (
                <Text key={t.trigger} className="text-sm text-ink-2">
                  • {t.detail}
                </Text>
              ))}
            </View>
          )}

          {canVerify && (
            <Pressable onPress={onVerify} accessibilityRole="button" className="gap-0.5 rounded-2xl border-2 border-gold bg-gold-tint p-4 active:opacity-80">
              <Text className="text-base font-semibold text-ink">{tl('Verify your identity')}</Text>
              <Text className="text-sm text-ink-3">{tl('A live selfie and a photo of a government ID. Takes about a minute, and you stay verified.')}</Text>
            </Pressable>
          )}

          {payMethods.length > 0 && (
            <View className="gap-2">
              <Text className="text-sm font-medium text-ink">{tl('Or pay ahead for this ride')}</Text>
              <View className="flex-row gap-3">
                {payMethods.map((m) => (
                  <Pressable key={m} onPress={() => onPayAhead(m)} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-line-strong py-3 active:bg-surface-3">
                    <Text className="text-base font-semibold text-ink">{m === 'GCASH' ? 'GCash' : m === 'PITAKA' ? 'Pitaka' : 'Maya'}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <Pressable onPress={onClose} accessibilityRole="button" className="items-center py-2">
            <Text className="text-sm font-semibold text-muted">{tl('Not now')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
