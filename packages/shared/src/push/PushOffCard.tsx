import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';

import { useSharedT } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { Text } from '../ui/Text';
import { askForPush, usePushStore } from './push';

/** Shown only while the phone blocks our notifications. Hidden in builds without push. */
export function PushOffCard({ body }: { body: string }) {
  const t = useSharedT();
  const allowed = usePushStore((s) => s.allowed);
  const canAsk = usePushStore((s) => s.canAsk);
  const userId = useAuthStore((s) => s.user?.id);
  if (allowed !== false || !userId) return null;
  const action = canAsk ? t('push.turnOn') : t('push.openSettings');
  return (
    <Pressable
      onPress={() => void askForPush(userId)}
      accessibilityRole="button"
      accessibilityLabel={`${t('push.off')}. ${body} ${action}`}
      className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-4 active:bg-surface-2"
    >
      <Ionicons name="notifications-off-outline" size={22} className="text-ink" />
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-ink">{t('push.off')}</Text>
        <Text className="text-sm text-ink-3">{body}</Text>
        <Text className="mt-1 text-sm font-semibold text-gold-icon">{action}</Text>
      </View>
    </Pressable>
  );
}
