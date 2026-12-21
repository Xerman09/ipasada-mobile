import Ionicons from '@expo/vector-icons/Ionicons';
import { SeasonGarland, useTheme } from '@itrike/shared';
import { router, Tabs } from 'expo-router';
import { type ColorValue, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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

/** The raised "+" in the middle of the bar: goes straight to booking (the Ride tab). */
function BookButton() {
  const t = useT();
  return (
    <View className="flex-1 items-center justify-center">
      <Pressable
        onPress={() => router.navigate('/')}
        accessibilityRole="button"
        accessibilityLabel={t('tab.book')}
        className="h-9 w-12 items-center justify-center rounded-full border-2 border-accent bg-primary shadow-sm active:opacity-80"
      >
        <Ionicons name="add" size={22} className="text-on-primary" />
      </Pressable>
    </View>
  );
}

/** Signed-in passenger app: Ride, Trips, Book (+), Safety, Account. */
export default function TabsLayout() {
  const t = useT();
  const { isDark, colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <>
      <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: isDark ? colors.surface : colors.primary },
        headerTintColor: isDark ? colors.ink : '#FFFFFF',
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold' },
        tabBarLabelStyle: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 11, lineHeight: 14 },
        // Room for the icon and a full-height label; the phone's bottom inset is added below it.
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.outline, height: 62 + insets.bottom, paddingTop: 2, paddingBottom: insets.bottom + 4 },
        tabBarInactiveTintColor: colors['ink-variant'],
        // Emerald: dark green on white, mint on the dark surface.
        tabBarActiveTintColor: colors.primary,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'iPasada', headerShown: false, tabBarLabel: t('tab.ride'), tabBarIcon: icon('compass-outline', 'compass') }} />
      <Tabs.Screen
        name="trips"
        options={{
          title: t('tab.trips'),
          headerBackground: () => (
            <View className="flex-1" style={{ backgroundColor: isDark ? colors.surface : colors.primary }}>
              <SeasonGarland top={insets.top} />
            </View>
          ),
          tabBarIcon: icon('receipt-outline', 'receipt'),
        }}
      />
      <Tabs.Screen name="book" options={{ title: t('tab.book'), tabBarButton: () => <BookButton /> }} />
      <Tabs.Screen name="safety" options={{ title: t('tab.safety'), tabBarIcon: icon('shield-outline', 'shield', 'tab-safety') }} />
      <Tabs.Screen name="account" options={{ title: t('tab.account'), headerShown: false, tabBarIcon: icon('person-outline', 'person', 'tab-account') }} />
      </Tabs>
      <AppTour />
    </>
  );
}
