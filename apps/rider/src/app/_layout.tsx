import '../../global.css';

import { accountApi, queryClient, useAuthStore } from '@itrike/shared';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

/** Drivers who may use the main app. Everyone else is still applying (onboarding). */
const WORKING_STATUSES = ['APPROVED', 'SUSPENDED', 'EXPIRED'];

function Spinner() {
  return (
    <View className="flex-1 items-center justify-center bg-brand-navy">
      <ActivityIndicator color="#F59E0B" size="large" accessibilityLabel="Loading" />
    </View>
  );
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
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#1E3250' } }}>
      <Stack.Protected guard={working} redirectTo={home}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!!user && !working} redirectTo={home}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={!user} redirectTo={home}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

/** Signed out: (auth). Applying: (onboarding). Approved, suspended or expired: (tabs). */
export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        {isHydrated ? <RootNavigator /> : <Spinner />}
        <StatusBar style="light" />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
