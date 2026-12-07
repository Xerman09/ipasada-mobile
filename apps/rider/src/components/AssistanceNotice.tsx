import Ionicons from '@expo/vector-icons/Ionicons';
import { type AssistanceLabel, Text } from '@itrike/shared';
import { View } from 'react-native';

import { type StringKey, useT } from '../i18n';

const ICONS = { WHEELCHAIR: 'accessibility', SENIOR: 'walk', BAGGAGE: 'bag-handle' } as const;
const LABELS: Record<AssistanceLabel['key'], StringKey> = { WHEELCHAIR: 'help.wheelchair', SENIOR: 'help.senior', BAGGAGE: 'help.baggage' };

/**
 * Phase 27: help the passenger asked for (a folded wheelchair, a senior who needs a hand, a lot
 * of baggage), shown on the offer and during the trip so the driver can get ready.
 */
export function AssistanceNotice({ items }: { items?: AssistanceLabel[] }) {
  const t = useT();
  if (!items?.length) return null;

  return (
    <View className="gap-1.5 rounded-xl border border-sky-300/50 bg-sky-400/10 px-3 py-2" accessibilityRole="summary">
      <Text className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-200">{t('help.title')}</Text>
      {items.map((a) => (
        <View key={a.key} className="flex-row items-center gap-2">
          <Ionicons name={ICONS[a.key] ?? 'information-circle'} size={18} className="text-sky-600 dark:text-sky-300" />
          <Text className="flex-1 text-sm font-medium text-ink">{LABELS[a.key] ? t(LABELS[a.key]) : a.label}</Text>
        </View>
      ))}
    </View>
  );
}
