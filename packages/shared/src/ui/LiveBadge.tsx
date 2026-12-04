import { View } from 'react-native';
import { Text } from './Text';

import { useLiveConnection } from '../services/useChannel';

const LABELS = {
  connected: { text: 'Live', dot: 'bg-brand-emerald' },
  connecting: { text: 'Connecting', dot: 'bg-brand-amber' },
  unavailable: { text: 'Offline', dot: 'bg-brand-crimson' },
  disconnected: { text: 'Offline', dot: 'bg-brand-crimson' },
} as const;

/** Shows whether live updates (Reverb) are connected. */
export function LiveBadge({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const state = useLiveConnection();
  const { text, dot } = LABELS[state];

  return (
    <View
      accessibilityLabel={`Live updates: ${text}`}
      className={`flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${tone === 'dark' ? 'bg-white/10' : 'bg-slate-100'}`}
    >
      <View className={`h-2 w-2 rounded-full ${dot}`} />
      <Text className={`text-xs font-medium ${tone === 'dark' ? 'text-slate-200' : 'text-slate-600'}`}>{text}</Text>
    </View>
  );
}
