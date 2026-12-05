import '../../global.css';

import { accountApi, AppUpdateModal, driverApi, queryClient, ReacceptGate, useAuthStore, useBrandFonts, useThemeStore } from '@itrike/shared';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { IncomingRideModal } from '../components/IncomingRideModal';
import { LocaleSync } from '../i18n';
// Defines the background location task at load, before anything renders.
import { startTripTracking, stopTripTracking } from '../services/locationTask';
import { startOfflineSync } from '../services/offlineQueue';

const header = {
  headerShown: true,
  headerStyle: { backgroundColor: '#0F1E36' },
  headerTintColor: '#FFFFFF',
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal',
} as const;

/** Account tab screens. */
const ACCOUNT_SCREENS: [name: string, title: string][] = [
  ['me/ratings', 'My ratings'],
  ['me/earnings', 'Earnings'],
  ['me/bonuses', 'Bonuses'],
  ['me/vehicle-care', 'Tricycle care'],
  ['me/wallet', 'Wallet'],
  ['me/booked-rides', 'Booked rides'],
  ['me/notifications', 'Notifications'],
  ['me/lost-items', 'Lost and found'],
  ['me/language', 'Language'],
  ['me/documents', 'Documents and tricycle'],
  ['me/emergency-contacts', 'Emergency contacts'],
  ['me/renew', 'Renew a paper'],
  ['me/conduct', 'Conduct notices'],
  ['me/help', 'Help center'],
  ['me/support/index', 'My requests'],
  ['me/support/new', 'Contact support'],
  ['me/legal', ''],
];

/** Drivers who may use the main app. Everyone else is still applying (onboarding). */
const WORKING_STATUSES = ['APPROVED', 'SUSPENDED', 'EXPIRED'];

function Spinner() {
  return (
    <View className="flex-1 items-center justify-center bg-brand-navy">
      <ActivityIndicator color="#F59E0B" size="large" accessibilityLabel="Loading" />
    </View>
  );
}

/** Polls for offers only while the driver is in a queue; the live event works regardless. */
function RideOffers() {
  const queue = useQuery({ queryKey: ['queue-status'], queryFn: driverApi.queueStatus, refetchInterval: 30_000 });
  return <IncomingRideModal inQueue={!!queue.data?.in_queue} />;
}

/**
 * Task 9.6: shares the GPS while the driver has a trip (also after an app restart) and
 * sends trip steps saved offline once the phone is back online.
 */
function TripServices() {
  const trip = useQuery({ queryKey: ['current-trip'], queryFn: driverApi.currentTrip, refetchInterval: 30_000 });
  const tripId = trip.data?.id ?? null;

  useEffect(() => startOfflineSync(), []);

  useEffect(() => {
    if (trip.isLoading) return;
    if (tripId) void startTripTracking();
    else void stopTripTracking();
  }, [tripId, trip.isLoading]);

  return null;
}

function RootNavigator() {
  const user = useAuthStore((s) => s.user);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me, enabled: !!user });

  if (user && me.isLoading) return <Spinner />;

  const status = me.data?.driver_profile?.verification_status;
  const working = !!user && !!status && WORKING_STATUSES.includes(status);
  // Where this user belongs: each guard sends anyone else there.
  const home = !user ? '/sign-in' : working ? '/' : '/application';

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#1E3250' } }}>
        <Stack.Protected guard={working} redirectTo={home}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="trip"
            options={{
              headerShown: true,
              title: 'Current trip',
              headerStyle: { backgroundColor: '#0F1E36' },
              headerTintColor: '#FFFFFF',
              headerShadowVisible: false,
              headerBackButtonDisplayMode: 'minimal',
            }}
          />
          <Stack.Screen
            name="queue"
            options={{
              headerShown: true,
              title: 'Terminal queue',
              headerStyle: { backgroundColor: '#0F1E36' },
              headerTintColor: '#FFFFFF',
              headerShadowVisible: false,
              headerBackButtonDisplayMode: 'minimal',
            }}
          />
          {ACCOUNT_SCREENS.map(([name, title]) => (
            <Stack.Screen key={name} name={name} options={{ ...header, title }} />
          ))}
        </Stack.Protected>
        <Stack.Protected guard={!!user && !working} redirectTo={home}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        <Stack.Protected guard={!user} redirectTo={home}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
      {/* Ride offers pop up over every screen while the driver works. */}
      {working && <RideOffers />}
      {working && <TripServices />}
    </>
  );
}

/** Signed out: (auth). Applying: (onboarding). Approved, suspended or expired: (tabs). */
export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const fontsReady = useBrandFonts();
  const themeReady = useThemeStore((s) => s.hydrated);
  const hydrateTheme = useThemeStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
    // The rider app is dark until its screens get light colors (dark-mode phase 6).
    void hydrateTheme('dark');
  }, [hydrate, hydrateTheme]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <LocaleSync />
        {isHydrated && fontsReady && themeReady ? <RootNavigator /> : <Spinner />}
        <StatusBar style="light" />
        {/* Task 9.7: checks for a newer APK on launch and on resume, signed in or not. */}
        <AppUpdateModal app="rider" />
      {/* Asks signed-in drivers to accept a changed Terms or Privacy Policy. */}
      <ReacceptGate />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
