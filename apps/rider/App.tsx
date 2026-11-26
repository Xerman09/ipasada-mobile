import './global.css';

import { LoginScreen, queryClient, useAuthStore } from '@itrike/shared';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { RiderTabs } from './src/navigation/RiderTabs';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: '#F59E0B', background: '#1E3250', card: '#0F1E36', text: '#FFFFFF', border: 'rgba(255,255,255,0.1)' },
};

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        {!isHydrated ? (
          <View className="flex-1 items-center justify-center bg-brand-navy">
            <ActivityIndicator color="#F59E0B" size="large" accessibilityLabel="Loading" />
          </View>
        ) : !user ? (
          <SafeAreaView className="flex-1 bg-brand-navy">
            <LoginScreen appName="iTrike Rider" tagline="Sign in to start your shift" tone="dark" />
          </SafeAreaView>
        ) : (
          // Keyed by user so a different sign-in starts with fresh screens.
          <NavigationContainer key={user.id} theme={theme}>
            <RiderTabs />
          </NavigationContainer>
        )}
        <StatusBar style="light" />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
