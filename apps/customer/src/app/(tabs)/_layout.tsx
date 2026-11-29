import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { useT } from '../../i18n';

/** Outline icon, filled while the tab is open. */
function icon(name: keyof typeof Ionicons.glyphMap, active: keyof typeof Ionicons.glyphMap) {
  return function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? active : name} color={color as string} size={size} />;
  };
}

/** Signed-in passenger app: Ride, Safety, Account. */
export default function TabsLayout() {
  const t = useT();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#0F1E36' },
        headerTintColor: '#FFFFFF',
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold' },
        tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: '#F1F5F9' },
        tabBarLabelStyle: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 11 },
        tabBarInactiveTintColor: '#94A3B8',
        tabBarActiveTintColor: '#B45309',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'iPasada', headerShown: false, tabBarLabel: t('tab.ride'), tabBarIcon: icon('navigate-outline', 'navigate') }} />
      <Tabs.Screen name="safety" options={{ title: t('tab.safety'), tabBarIcon: icon('shield-checkmark-outline', 'shield-checkmark') }} />
      <Tabs.Screen name="account" options={{ title: t('tab.account'), headerShown: false, tabBarIcon: icon('person-circle-outline', 'person-circle') }} />
    </Tabs>
  );
}
