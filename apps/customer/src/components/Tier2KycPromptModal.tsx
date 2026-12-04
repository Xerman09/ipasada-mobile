import type { PaymentMethod, UpgradeOption, UpgradeTrigger } from '@itrike/shared';
import { Modal, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

/**
 * Task 5.4 / 9.3: shown when the pickup's risk check needs more than a Tier 1 cash ride.
 * The passenger can verify their identity (Tier 2 eKYC) or pay ahead with GCash or Maya.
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
  const canVerify = options.some((o) => o.action === 'COMPLETE_TIER_2_KYC');
  const payMethods = options.find((o) => o.action === 'SWITCH_TO_DIGITAL_PREPAYMENT')?.payment_methods ?? [];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <View className="gap-4 rounded-t-3xl bg-white p-5 pb-8" accessibilityViewIsModal>
          <View className="gap-1">
            <Text className="text-xl font-semibold text-brand-navy" accessibilityRole="header">
              One more step for this ride
            </Text>
            <Text className="text-sm text-slate-600">To keep drivers safe, this ride needs a verified passenger or payment ahead of time.</Text>
          </View>

          {triggers.length > 0 && (
            <View className="gap-1 rounded-xl bg-slate-100 p-3">
              <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500">Why</Text>
              {triggers.map((t) => (
                <Text key={t.trigger} className="text-sm text-slate-700">
                  • {t.detail}
                </Text>
              ))}
            </View>
          )}

          {canVerify && (
            <Pressable onPress={onVerify} accessibilityRole="button" className="gap-0.5 rounded-2xl border-2 border-brand-amber bg-brand-amber/10 p-4 active:opacity-80">
              <Text className="text-base font-semibold text-brand-navy">Verify your identity</Text>
              <Text className="text-sm text-slate-600">A live selfie and a photo of a government ID. Takes about a minute, and you stay verified.</Text>
            </Pressable>
          )}

          {payMethods.length > 0 && (
            <View className="gap-2">
              <Text className="text-sm font-medium text-brand-navy">Or pay ahead for this ride</Text>
              <View className="flex-row gap-3">
                {payMethods.map((m) => (
                  <Pressable key={m} onPress={() => onPayAhead(m)} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-slate-300 py-3 active:bg-slate-100">
                    <Text className="text-base font-semibold text-brand-navy">{m === 'GCASH' ? 'GCash' : 'Maya'}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <Pressable onPress={onClose} accessibilityRole="button" className="items-center py-2">
            <Text className="text-sm font-semibold text-slate-500">Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
