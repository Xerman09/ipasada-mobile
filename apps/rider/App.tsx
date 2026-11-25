import './global.css';

import { LoginScreen, queryClient, useAuthStore } from '@itrike/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const [onShift, setOnShift] = useState(false);
  // Wallet balance comes from the API in Phase 6; the pill turns crimson below ₱0.00.
  const balance = 0;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <SafeAreaView className="flex-1 bg-brand-navy">
          {!isHydrated ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator color="#F59E0B" size="large" accessibilityLabel="Loading" />
            </View>
          ) : !user ? (
            <LoginScreen appName="iTrike Rider" tagline="Sign in to start your shift" tone="dark" />
          ) : (
            <>
              <View className="flex-row items-center justify-between bg-brand-navy px-4 py-3">
                <View>
                  <Text className="text-xl font-semibold text-white">iTrike Rider</Text>
                  <Text className="text-sm text-slate-300">{user.full_name ?? user.phone_number}</Text>
                  <Text
                    className={`mt-1 self-start rounded-full px-2 py-0.5 text-xs font-semibold text-white ${balance < 0 ? 'bg-brand-crimson' : 'bg-brand-emerald'}`}
                  >
                    Wallet ₱{balance.toFixed(2)}
                  </Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <Text className="text-sm font-medium text-slate-300">{onShift ? 'On shift' : 'Off shift'}</Text>
                  <Switch
                    value={onShift}
                    onValueChange={setOnShift}
                    trackColor={{ false: '#475569', true: '#10B981' }}
                    thumbColor="#FFFFFF"
                    accessibilityLabel="Shift toggle"
                  />
                  <Pressable
                    onPress={signOut}
                    accessibilityRole="button"
                    hitSlop={8}
                    className="ml-2 rounded-lg border border-white/20 px-3 py-1.5 active:opacity-70"
                  >
                    <Text className="text-sm font-medium text-white">Sign out</Text>
                  </Pressable>
                </View>
              </View>

              <View className="flex-1 gap-4 bg-brand-slate p-4">
                <View className="rounded-2xl border border-white/10 bg-brand-navy p-4">
                  <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400">Terminal queue</Text>
                  {onShift ? (
                    <>
                      <Text className="mt-2 text-5xl font-semibold text-brand-amber">#—</Text>
                      <Text className="mt-1 text-sm text-slate-300">Take a pre-shift selfie at your terminal to join the line.</Text>
                    </>
                  ) : (
                    <Text className="mt-2 text-base text-slate-300">Turn on your shift to join your terminal queue.</Text>
                  )}
                </View>

                <View className="rounded-2xl border border-white/10 bg-brand-navy p-4">
                  <Text className="text-xs font-semibold uppercase tracking-wide text-slate-400">Today</Text>
                  <View className="mt-2 flex-row justify-between">
                    <Text className="text-sm text-slate-300">Trips</Text>
                    <Text className="text-sm font-semibold text-white">0</Text>
                  </View>
                </View>
              </View>
            </>
          )}
        </SafeAreaView>
        <StatusBar style="light" />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
