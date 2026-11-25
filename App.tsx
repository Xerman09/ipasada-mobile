import './global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { queryClient } from './src/services/queryClient';
import { useAuthStore } from './src/stores/authStore';

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <SafeAreaView className="flex-1 bg-brand-navy">
          <View className="flex-1 items-center justify-center bg-brand-canvas px-6">
            <Text className="text-3xl font-bold text-brand-navy">iTrike</Text>
            <Text className="mt-1 text-base text-brand-slate">iPASADA Tricycle Ride-Hailing</Text>
            <View className="mt-6 flex-row gap-3">
              <Text className="rounded-full bg-brand-amber px-4 py-1 font-semibold text-white">iRide</Text>
              <Text className="rounded-full bg-brand-sky px-4 py-1 font-semibold text-white">weRide</Text>
            </View>
          </View>
        </SafeAreaView>
        <StatusBar style="light" />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
