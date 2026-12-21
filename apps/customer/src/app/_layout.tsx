import '../../global.css';

import { accountApi, AppUpdateModal, PushSync, queryClient, ReacceptGate, SeasonColors, SeasonSync, StagingLabel, useAuthStore, useBrandFonts, useIntroStore, useTheme, useSeasonStore, useThemeStore } from '@itrike/shared';
import { Outfit_600SemiBold, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import { useFonts } from 'expo-font';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useGameStore } from '../game/store';
import { LocaleSync, useTl } from '../i18n';
import { useLightMode } from '../services/lightMode';

/** Ride screens: an emerald header in light mode, the dark surface in dark mode. */
function useHeaders() {
  const { isDark, colors } = useTheme();
  const header = {
    headerShown: true,
    headerStyle: { backgroundColor: isDark ? colors.surface : colors.primary },
    headerTintColor: isDark ? colors.ink : '#FFFFFF',
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
  } as const;
  /** Account sub-screens: a plain header on the page color, like Grab's account pages. */
  const accountHeader = {
    ...header,
    headerStyle: { backgroundColor: colors.surface },
    headerTintColor: colors.ink,
    headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold' },
  } as const;
  return { header, accountHeader, isDark, colors };
}

/** Phase 44: the seasonal look. Simple mode shows none; data saver keeps the colors without the pictures. */
function Season() {
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me, staleTime: 60_000 });
  return <SeasonSync useLocation simple={me.data?.preferences?.simple_mode ?? false} pictures={!useLightMode()} />;
}

/** Phase 47: whether Pasada Dash is on, kept on the phone so it is still there without signal. */
function GameSwitch() {
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me, staleTime: 60_000 });
  const on = me.data ? me.data.game_enabled === true : null;
  useEffect(() => {
    if (on !== null) useGameStore.getState().setOn(on);
  }, [on]);
  return null;
}

const ACCOUNT_SCREENS: [name: string, title: string][] = [
  ['me/info', 'My information'],
  ['me/edit', 'Edit details'],
  ['me/places', 'Saved places'],
  ['me/payments', 'Payment methods'],
  ['me/pitaka', 'Pitaka'],
  ['me/discount', 'Fare discount'],
  ['me/rides', 'Ride history'],
  ['me/game', 'Pasada Dash'],
  ['me/rewards', 'Rewards'],
  ['me/booked-rides', 'Booked rides'],
  ['me/notifications', 'Notifications'],
  ['me/settings', 'Settings'],
  ['me/privacy', 'Privacy and data'],
  ['me/help', 'Help center'],
  ['me/support/index', 'My requests'],
  ['me/support/new', 'Contact support'],
  ['me/legal', ''],
  ['me/delete', 'Delete account'],
];

/** Signed-out users only reach (auth), starting with the intro on first launch; signed-in passengers reach (tabs) and the ride screens. */
export default function RootLayout() {
  const tl = useTl();
  const hydrate = useAuthStore((s) => s.hydrate);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const user = useAuthStore((s) => s.user);
  const brandFonts = useBrandFonts();
  // Passenger headings (Outfit) and fares (Space Mono); the system font stands in if they fail.
  const [extraLoaded, extraError] = useFonts({ Outfit_600SemiBold, Outfit_700Bold, SpaceMono_700Bold });
  const fontsReady = brandFonts && (extraLoaded || !!extraError);
  const introSeen = useIntroStore((s) => s.seen);
  const hydrateIntro = useIntroStore((s) => s.hydrate);
  const markIntroSeen = useIntroStore((s) => s.markSeen);
  const themeReady = useThemeStore((s) => s.hydrated);
  const hydrateTheme = useThemeStore((s) => s.hydrate);
  const { header, accountHeader, isDark, colors } = useHeaders();

  useEffect(() => {
    hydrate();
    hydrateIntro();
    useSeasonStore.getState().load();
    useGameStore.getState().load();
    // Follows the phone until the passenger picks Light or Dark in Settings.
    void hydrateTheme('system');
  }, [hydrate, hydrateIntro, hydrateTheme]);

  // Someone who has signed in on this device does not need the intro after signing out.
  useEffect(() => {
    if (user && introSeen === false) void markIntroSeen();
  }, [user, introSeen, markIntroSeen]);

  if (!isHydrated || !fontsReady || introSeen === null || !themeReady) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={colors.primary} size="large" accessibilityLabel={tl('Loading')} />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleSync />
      {user && <Season />}
      {user && <GameSwitch />}
      <SafeAreaProvider>
        <SeasonColors>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
          {/* A first launch shows the intro slides (welcome) before sign-in. */}
          <Stack.Protected guard={!!user} redirectTo={introSeen ? '/sign-in' : '/welcome'}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="booking/[id]" options={{ ...header, title: tl('Your ride') }} />
            <Stack.Screen name="verify-identity" options={{ ...header, title: tl('Verify your identity') }} />
            {ACCOUNT_SCREENS.map(([name, title]) => (
              <Stack.Screen key={name} name={name} options={{ ...accountHeader, title }} />
            ))}
          </Stack.Protected>
          <Stack.Protected guard={!user} redirectTo="/">
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
        {/* Notifications: a passenger is asked when they first book (BookingScreen). */}
        <PushSync />
        {/* Staging builds only: a label on every screen, so they are never taken for the real app. */}
        <StagingLabel />
        <StatusBar style={user || isDark ? 'light' : 'dark'} />
        {/* Task 9.7: checks for a newer APK on launch and on resume, signed in or not. */}
        <AppUpdateModal app="customer" />
        {/* Asks signed-in passengers to accept a changed Terms or Privacy Policy. */}
        <ReacceptGate />
        </SeasonColors>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
