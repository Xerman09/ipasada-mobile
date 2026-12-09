import { View } from 'react-native';
import { Text } from '@itrike/shared';

/**
 * The 4-digit boarding PIN (Task 6.3). The driver asks for it at pickup and enters it to start
 * the trip, so the passenger knows they boarded the right tricycle. Never shown to drivers.
 */
export function BoardingPinCard({ pin }: { pin: string }) {
  return (
    <View className="items-center gap-2 rounded-3xl bg-primary dark:bg-surface-3 px-5 py-6" accessible accessibilityLabel={`Boarding PIN ${pin.split('').join(' ')}`}>
      <Text className="text-xs font-semibold uppercase tracking-widest text-white/80 dark:text-slate-300">Boarding PIN</Text>
      <View className="flex-row gap-3">
        {pin.split('').map((digit, i) => (
          <View key={i} className="h-16 w-12 items-center justify-center rounded-xl bg-surface">
            <Text className="text-4xl font-bold text-ink" style={{ fontVariant: ['tabular-nums'] }}>
              {digit}
            </Text>
          </View>
        ))}
      </View>
      <Text className="text-center text-sm text-white/80 dark:text-slate-300">Tell this to your driver when you board. Do not share it before the tricycle arrives.</Text>
    </View>
  );
}
