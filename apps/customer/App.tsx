import './global.css';

import { queryClient, useAuthStore } from '@itrike/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

type Service = 'IRIDE' | 'WERIDE';

const SERVICES: { id: Service; name: string; note: string; badge: string; active: string }[] = [
  { id: 'IRIDE', name: 'iRide', note: 'Solo express trip', badge: 'bg-brand-amber', active: 'border-brand-amber' },
  { id: 'WERIDE', name: 'weRide', note: 'Shared, pay only your distance', badge: 'bg-brand-sky', active: 'border-brand-sky' },
];

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const [service, setService] = useState<Service>('IRIDE');

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <SafeAreaView className="flex-1 bg-brand-navy" edges={['top']}>
          <View className="bg-brand-navy px-4 pb-4 pt-2">
            <Text className="text-2xl font-semibold text-white">iTrike</Text>
            <Text className="text-sm text-slate-300">Book a tricycle from your TODA</Text>
          </View>

          <View className="flex-1 bg-brand-canvas">
            {/* Map lands in Phase 9.3 (HomeMapScreen). */}
            <View className="m-4 flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white">
              <Text className="text-sm text-slate-500">Map of your pickup area</Text>
            </View>

            <View className="rounded-t-3xl border border-slate-200 bg-white p-4">
              <Text className="mb-3 text-base font-medium text-brand-navy">Choose a ride</Text>
              <View className="flex-row gap-3">
                {SERVICES.map((s) => (
                  <Pressable
                    key={s.id}
                    onPress={() => setService(s.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: service === s.id }}
                    className={`flex-1 rounded-2xl border-2 bg-white p-3 active:opacity-80 ${service === s.id ? s.active : 'border-slate-200'}`}
                  >
                    <Text className={`self-start rounded-full px-2 py-0.5 text-xs font-semibold text-white ${s.badge}`}>{s.name}</Text>
                    <Text className="mt-2 text-sm text-slate-600">{s.note}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable className="mt-4 items-center rounded-xl bg-brand-amber px-3 py-3 active:scale-[0.98]">
                <Text className="text-base font-semibold text-brand-navy">Set pickup and drop off</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
        <StatusBar style="light" />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
