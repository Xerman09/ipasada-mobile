import { View } from 'react-native';
import { Text } from './Text';

import { useLiveConnection } from '../services/useChannel';
import { useSharedT } from '../i18n';

const LABELS = {
  connected: { text: 'live.connected', dot: 'bg-brand-emerald' },
  connecting: { text: 'live.connecting', dot: 'bg-brand-amber' },
  unavailable: { text: 'live.offline', dot: 'bg-brand-crimson' },
  disconnected: { text: 'live.offline', dot: 'bg-brand-crimson' },
} as const;

/** Shows whether live updates (Reverb) are connected. */
export function LiveBadge({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const state = useLiveConnection();
  const tr = useSharedT();
  const text = tr(LABELS[state].text);
  const dot = LABELS[state].dot;

  return (
    <View
      accessibilityLabel={tr('live.label', { state: text })}
      className={`flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${tone === 'dark' ? 'bg-white/10' : 'bg-surface-3'}`}
    >
      <View className={`h-2 w-2 rounded-full ${dot}`} />
      <Text className={`text-xs font-medium ${tone === 'dark' ? 'text-slate-200' : 'text-ink-3'}`}>{text}</Text>
    </View>
  );
}
