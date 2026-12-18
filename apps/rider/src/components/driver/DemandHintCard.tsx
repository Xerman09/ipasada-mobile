import Ionicons from '@expo/vector-icons/Ionicons';
import { driverApi, Text } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { Linking, Pressable, View } from 'react-native';

import { useTl } from '../../i18n';

/**
 * Phase 36.5: where rides usually start at this hour in the driver's TODA, from the demand
 * report's numbers. Hidden when no spot is busy enough to mention. Tap to open it in maps.
 */
export function DemandHintCard() {
  const tl = useTl();
  const hint = useQuery({ queryKey: ['demand-hint'], queryFn: driverApi.demandHint, refetchInterval: 10 * 60_000, staleTime: 5 * 60_000 }).data;
  if (!hint) return null;

  const rides = Math.max(1, Math.round(hint.usual_per_hour));
  const usual = rides === 1 ? tl('Usually about 1 ride starts there at this hour.') : tl('Usually about {n} rides start there at this hour.', { n: rides });
  return (
    <Pressable
      onPress={() => void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${hint.latitude},${hint.longitude}`).catch(() => undefined)}
      accessibilityRole="button"
      accessibilityLabel={`${tl('Busy near {place} now', { place: hint.label })}. ${usual} ${tl('Open in maps')}`}
      className="flex-row items-start gap-3 rounded-2xl border border-ink/10 bg-surface p-4"
    >
      <View className="items-center justify-center rounded-full bg-brand-amber/15" style={{ width: 36, height: 36 }}>
        <Ionicons name="trending-up" size={18} className="text-amber-600 dark:text-brand-amber" />
      </View>
      <View className="flex-1">
        <Text className="font-jakarta-bold text-[15px] text-ink" numberOfLines={2}>
          {tl('Busy near {place} now', { place: hint.label })}
        </Text>
        <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-muted">{usual}</Text>
      </View>
      <Ionicons name="navigate-outline" size={18} className="text-muted" />
    </Pressable>
  );
}
