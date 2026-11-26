import './global.css';

import { LoginScreen, queryClient, useAuthStore } from '@itrike/shared';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { CustomerTabs } from './src/navigation/CustomerTabs';

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: '#0F1E36', background: '#F8FAFC', card: '#FFFFFF', text: '#0F1E36', border: '#E2E8F0' },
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
          <View className="flex-1 items-center justify-center bg-brand-canvas">
            <ActivityIndicator color="#F59E0B" size="large" accessibilityLabel="Loading" />
          </View>
        ) : !user ? (
          <SafeAreaView className="flex-1 bg-brand-canvas">
            <LoginScreen appName="iTrike" tagline="Sign in to book a tricycle from your TODA" tone="light" />
          </SafeAreaView>
        ) : (
          // Keyed by user so a different sign-in starts with fresh screens.
          <NavigationContainer key={user.id} theme={theme}>
            <CustomerTabs />
          </NavigationContainer>
        )}
        <StatusBar style={user ? 'light' : 'dark'} />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
