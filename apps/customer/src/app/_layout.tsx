import '../../global.css';

import { AppUpdateModal, queryClient, useAuthStore, useBrandFonts } from '@itrike/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const header = {
  headerShown: true,
  headerStyle: { backgroundColor: '#0F1E36' },
  headerTintColor: '#FFFFFF',
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal',
} as const;

/** Account sub-screens: a light header, like Grab's account pages. */
const accountHeader = {
  ...header,
  headerStyle: { backgroundColor: '#FFFFFF' },
  headerTintColor: '#0F1E36',
  headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold' },
} as const;

const ACCOUNT_SCREENS: [name: string, title: string][] = [
  ['me/info', 'My information'],
  ['me/places', 'Saved places'],
  ['me/payments', 'Payment methods'],
  ['me/rides', 'Ride history'],
  ['me/settings', 'Settings'],
  ['me/privacy', 'Privacy and data'],
  ['me/help', 'Help center'],
  ['me/legal', ''],
  ['me/delete', 'Delete account'],
];

/** Signed-out users only reach (auth); signed-in passengers reach (tabs) and the ride screens. */
export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const user = useAuthStore((s) => s.user);
  const fontsReady = useBrandFonts();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (!isHydrated || !fontsReady) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-canvas">
        <ActivityIndicator color="#F59E0B" size="large" accessibilityLabel="Loading" />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F8FAFC' } }}>
          <Stack.Protected guard={!!user} redirectTo="/sign-in">
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="booking/[id]" options={{ ...header, title: 'Your ride' }} />
            <Stack.Screen name="verify-identity" options={{ ...header, title: 'Verify your identity' }} />
            {ACCOUNT_SCREENS.map(([name, title]) => (
              <Stack.Screen key={name} name={name} options={{ ...accountHeader, title }} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={!user} redirectTo="/">
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
        <StatusBar style={user ? 'light' : 'dark'} />
        {/* Task 9.7: checks for a newer APK on launch and on resume, signed in or not. */}
        <AppUpdateModal app="customer" />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
