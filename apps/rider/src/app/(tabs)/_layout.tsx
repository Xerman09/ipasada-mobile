import Ionicons from '@expo/vector-icons/Ionicons';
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
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#0F1E36' },
        headerTintColor: '#FFFFFF',
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: '#1E3250' },
        tabBarStyle: { backgroundColor: '#0F1E36', borderTopColor: 'rgba(255,255,255,0.1)' },
        tabBarActiveTintColor: '#F59E0B',
        tabBarInactiveTintColor: '#94A3B8',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'iPasada Rider', tabBarLabel: t('tab.dashboard'), tabBarIcon: icon('speedometer-outline') }} />
      <Tabs.Screen name="trips" options={{ title: t('tab.trips'), tabBarIcon: icon('time-outline') }} />
      <Tabs.Screen name="account" options={{ title: t('tab.account'), tabBarIcon: icon('person-circle-outline') }} />
    </Tabs>
  );
}
