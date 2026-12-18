import Ionicons from '@expo/vector-icons/Ionicons';
import { type RoadRestriction, Text } from '@itrike/shared';
import { Pressable, View } from 'react-native';

import type { MapArea } from './mapTypes';
import { useTl } from '../../i18n';

/** Phase 36.1: the town's no-stop roads as map areas. */
export function toAreas(restrictions: RoadRestriction[] | undefined): MapArea[] {
  return (restrictions ?? [])
    .filter((r) => r.points.length >= 3)
    .map((r) => ({ key: r.id, name: r.name, reason: r.reason, points: r.points.map(([latitude, longitude]) => ({ latitude, longitude })) }));
}

/** Red fill and edge for a no-stop area, on both the phone and browser maps. */
export const AREA_FILL = 'rgba(220,38,38,0.22)';
export const AREA_EDGE = 'rgba(220,38,38,0.85)';

/** Phase 36.1: why the tapped area is closed to tricycles. Tap to close. */
export function AreaBanner({ area, onClose }: { area: MapArea; onClose: () => void }) {
  const tl = useTl();
  return (
    <Pressable
      onPress={onClose}
      accessibilityRole="button"
      accessibilityLabel={tl('Close')}
      className="absolute left-3 right-16 top-3 flex-row items-start gap-2 rounded-2xl border border-red-300 bg-surface p-3 dark:border-red-800"
    >
      <Ionicons name="remove-circle" size={18} color="#DC2626" />
      <View className="flex-1">
        <Text className="font-jakarta-bold text-[14px] text-ink">{tl('No stopping: {name}', { name: area.name })}</Text>
        <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-ink-2">
          {area.reason ? tl('Tricycles may not pick up or drop off here ({reason}).', { reason: area.reason }) : tl('Tricycles may not pick up or drop off here.')}
        </Text>
      </View>
    </Pressable>
  );
}
