import Ionicons from '@expo/vector-icons/Ionicons';
import { Text } from '@itrike/shared';
import { View } from 'react-native';

import { useT } from '../i18n';

/** Phase 46.3: how many will ride. Shows nothing when the passenger was not asked. */
export function PassengerCount({ count }: { count?: number | null }) {
  const t = useT();
  if (!count) return null;

  return (
    <View className="flex-row items-center gap-2">
      <Ionicons name={count > 1 ? 'people' : 'person'} size={18} className="text-ink-2" />
      <Text className="font-jakarta-semibold text-[15px] text-ink">{count === 1 ? t('people.one') : t('people.n', { n: count })}</Text>
    </View>
  );
}
