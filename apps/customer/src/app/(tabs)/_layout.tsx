import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { type ColorValue, View } from 'react-native';

import { useT } from '../../i18n';
import { AppTour, useTourTarget } from '../../tour/AppTour';

type IconName = keyof typeof Ionicons.glyphMap;

/** A tab icon the how-to tour can point at. */
function TourTabIcon({ tour, name, color, size }: { tour: string; name: IconName; color: string; size: number }) {
  const target = useTourTarget(tour);
  return (
    <View {...target}>
      <Ionicons name={name} color={color} size={size} />
    </View>
  );
}

/** Outline icon, filled while the tab is open. */
function icon(name: IconName, active: IconName, tour?: string) {
  return function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return tour ? (
      <TourTabIcon tour={tour} name={focused ? active : name} color={color as string} size={size} />
    ) : (
      <Ionicons name={focused ? active : name} color={color as string} size={size} />
    );
  };
}

/** Signed-in passenger app: Ride, Safety, Account. */
export default function TabsLayout() {
  const t = useT();

  return (
    <>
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
      <Tabs.Screen name="safety" options={{ title: t('tab.safety'), tabBarIcon: icon('shield-checkmark-outline', 'shield-checkmark', 'tab-safety') }} />
      <Tabs.Screen name="account" options={{ title: t('tab.account'), headerShown: false, tabBarIcon: icon('person-circle-outline', 'person-circle', 'tab-account') }} />
      </Tabs>
      <AppTour />
    </>
  );
}
