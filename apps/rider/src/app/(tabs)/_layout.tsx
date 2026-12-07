import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@itrike/shared';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useT } from '../../i18n';

function icon(name: keyof typeof Ionicons.glyphMap) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };
}

/** Approved rider app: Dashboard, Trips, Account. */
export default function TabsLayout() {
  const t = useT();
  const { isDark, colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: isDark ? colors.surface : '#0F1E36' },
        headerTintColor: isDark ? colors.ink : '#FFFFFF',
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.canvas },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors['line-soft'] },
        // amber on the dark surface, amber-700 on white
        tabBarActiveTintColor: isDark ? '#F59E0B' : '#B45309',
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'iPasada Rider', tabBarLabel: t('tab.dashboard'), tabBarIcon: icon('speedometer-outline') }} />
      <Tabs.Screen name="trips" options={{ title: t('tab.trips'), tabBarIcon: icon('time-outline') }} />
      <Tabs.Screen name="account" options={{ title: t('tab.account'), tabBarIcon: icon('person-circle-outline') }} />
    </Tabs>
  );
}
