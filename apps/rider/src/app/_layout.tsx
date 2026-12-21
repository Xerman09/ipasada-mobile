import '../../global.css';

import { accountApi, AppUpdateModal, driverApi, PushSync, queryClient, ReacceptGate, SeasonSync, StagingLabel, useAuthStore, useBrandFonts, useSeasonStore, useTheme, useThemeStore } from '@itrike/shared';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { IncomingRideModal } from '../components/IncomingRideModal';
import { LocaleSync, useTl } from '../i18n';
// Defines the background location task at load, before anything renders.
import { startTripTracking, stopTripTracking } from '../services/locationTask';
import { startOfflineSync } from '../services/offlineQueue';
import { keepTrip } from '../services/savedTrip';

/** A navy header in light mode, the dark surface in dark mode (the same as the passenger app). */
function useHeader() {
  const { isDark, colors } = useTheme();
  return {
    headerShown: true,
    headerStyle: { backgroundColor: isDark ? colors.surface : '#0F1E36' },
    headerTintColor: isDark ? colors.ink : '#FFFFFF',
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
  } as const;
}

/** Account tab screens. */
const ACCOUNT_SCREENS: [name: string, title: string][] = [
  ['me/ratings', 'My ratings'],
  ['me/earnings', 'Earnings'],
  ['me/bonuses', 'Bonuses'],
  ['me/vehicle-care', 'Tricycle care'],
  ['me/no-stop-roads', "Roads where you can't stop"],
  ['me/wallet', 'Wallet'],
  ['me/payouts', 'Weekly payout'],
  ['me/booked-rides', 'Booked rides'],
  ['me/notifications', 'Notifications'],
  ['me/lost-items', 'Lost and found'],
  ['me/language', 'Language and display'],
  ['me/documents', 'Documents and tricycle'],
  ['me/emergency-contacts', 'Emergency contacts'],
  ['me/renew', 'Renew a paper'],
  ['me/conduct', 'Conduct notices'],
  ['me/help', 'Help center'],
  ['me/support/index', 'My requests'],
  ['me/support/new', 'Contact support'],
  ['me/delete', 'Delete account'],
  ['me/legal', ''],
];

/** Drivers who may use the main app. Everyone else is still applying (onboarding). */
const WORKING_STATUSES = ['APPROVED', 'SUSPENDED', 'EXPIRED'];

function Spinner() {
  const tl = useTl();
  return (
    <View className="flex-1 items-center justify-center bg-canvas">
      <ActivityIndicator color="#F59E0B" size="large" accessibilityLabel={tl('Loading')} />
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
function TripServices({ userId }: { userId: string }) {
  const trip = useQuery({ queryKey: ['current-trip'], queryFn: driverApi.currentTrip, refetchInterval: 30_000 });
  const tripId = trip.data?.id ?? null;
  const known = trip.data !== undefined;

  useEffect(() => startOfflineSync(), []);
  useEffect(() => keepTrip(userId), [userId]);

  useEffect(() => {
    // No answer yet (opened without signal): a trip may be going on, so leave the tracking as it is.
    if (!known) return;
    if (tripId) void startTripTracking();
    else void stopTripTracking();
  }, [tripId, known]);

  return null;
}

function RootNavigator() {
  const tl = useTl();
  const user = useAuthStore((s) => s.user);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me, enabled: !!user });
  const header = useHeader();
  const { colors } = useTheme();

  // Kept with the signed-in user, so an approved driver gets the main app without signal too.
  const latest = me.data?.driver_profile?.verification_status;
  useEffect(() => {
    const current = useAuthStore.getState().user;
    if (latest && current && current.id === me.data?.id && current.driver_status !== latest) {
      useAuthStore.setState({ user: { ...current, driver_status: latest } });
    }
  }, [latest, me.data?.id]);

  const status = latest ?? user?.driver_status;
  if (user && me.isLoading && !(status && WORKING_STATUSES.includes(status))) return <Spinner />;

  const working = !!user && !!status && WORKING_STATUSES.includes(status);
  // Where this user belongs: each guard sends anyone else there.
  const home = !user ? '/sign-in' : working ? '/' : '/application';

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
        <Stack.Protected guard={working} redirectTo={home}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="trip"
            options={{
              ...header,
              title: tl('Current trip'),
            }}
          />
          <Stack.Screen
            name="queue"
            options={{
              ...header,
              title: tl('Terminal queue'),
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
      {/* Offers, and news about an application, must arrive with the app closed: asked right after sign-in. */}
      <PushSync ask={!!user} />
      {/* Ride offers pop up over every screen while the driver works. */}
      {working && <RideOffers />}
      {working && <TripServices userId={user.id} />}
      {/* Phase 44: the driver's town is their TODA's. */}
      {working && <SeasonSync useLocation={false} />}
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
  const { isDark } = useTheme();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    hydrate();
    useSeasonStore.getState().load();
    // Follows the phone until the driver picks Light or Dark (Account → Language and display).
    void hydrateTheme('system');
  }, [hydrate, hydrateTheme]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <LocaleSync />
        {isHydrated && fontsReady && themeReady ? <RootNavigator /> : <Spinner />}
        {/* Signed in, every screen has a navy or dark header; signed-out screens are light in light mode. */}
        {/* Staging builds only: a label on every screen, so they are never taken for the real app. */}
        <StagingLabel />
        <StatusBar style={user || isDark ? 'light' : 'dark'} />
        {/* Task 9.7: checks for a newer APK on launch and on resume, signed in or not. */}
        <AppUpdateModal app="rider" />
      {/* Asks signed-in drivers to accept a changed Terms or Privacy Policy. */}
      <ReacceptGate />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
