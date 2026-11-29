import { authErrorMessage, driverApi } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Empty, Page, peso, Section, shortDate } from '../../components/account/RiderUI';

/** GET /driver/earnings: fares collected, commission taken from the wallet and what was kept, per day. */
export function EarningsScreen() {
  const [days, setDays] = useState<7 | 30>(7);
  const earnings = useQuery({ queryKey: ['driver-earnings', days], queryFn: () => driverApi.earnings(days) });
  const data = earnings.data;
  const best = data ? Math.max(1, ...data.by_day.map((d) => d.kept)) : 1;

  return (
    <Page>
      <View className="flex-row gap-2 rounded-full p-1" style={{ backgroundColor: 'rgba(255,255,255,0.06)' }} accessibilityRole="tablist">
        {([7, 30] as const).map((d) => (
          <Pressable
            key={d}
            onPress={() => setDays(d)}
            accessibilityRole="tab"
            accessibilityState={{ selected: d === days }}
            className={`h-10 flex-1 items-center justify-center rounded-full ${d === days ? 'bg-brand-amber' : ''}`}
          >
            <Text className={`font-jakarta-bold text-[14px] ${d === days ? 'text-brand-navy' : 'text-slate-300'}`}>Last {d} days</Text>
          </Pressable>
        ))}
      </View>

      {earnings.isLoading ? (
        <ActivityIndicator color="#F59E0B" size="large" />
      ) : earnings.isError || !data ? (
        <Empty icon="cloud-offline-outline" title="Couldn’t load your earnings" body={authErrorMessage(earnings.error)} />
      ) : (
        <>
          <View className="gap-1 rounded-2xl border border-white/10 bg-brand-navy p-5">
            <Text className="font-jakarta-semibold text-[12px] uppercase tracking-[0.8px] text-slate-400">You kept</Text>
            <Text className="font-jakarta-extrabold text-[36px] text-white">{peso(data.totals.kept)}</Text>
            <Text className="font-jakarta text-[14px] text-slate-300">
              {peso(data.totals.fares)} in fares from {data.totals.passengers} passenger{data.totals.passengers === 1 ? '' : 's'}, less {peso(data.totals.commission)} commission
            </Text>
          </View>

          <Section title="Day by day" footer="Fares are what passengers paid you. Commission was taken from your credit wallet after each trip.">
            {data.by_day.map((d, i) => (
              <View key={d.day} className={`gap-2 px-4 py-3 ${i === data.by_day.length - 1 ? '' : 'border-b border-white/10'}`}>
                <View className="flex-row items-center justify-between">
                  <Text className="font-jakarta-semibold text-[14px] text-white">{shortDate(d.day)}</Text>
                  <Text className={`font-jakarta-bold text-[15px] ${d.kept > 0 ? 'text-white' : 'text-slate-500'}`}>{peso(d.kept)}</Text>
                </View>
                <View className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}>
                  <View className="h-1.5 rounded-full bg-brand-emerald" style={{ width: `${Math.max(0, (d.kept / best) * 100)}%` }} />
                </View>
                <Text className="font-jakarta text-[12px] text-slate-400">
                  {d.passengers} passenger{d.passengers === 1 ? '' : 's'} · fares {peso(d.fares)} · commission {peso(d.commission)}
                </Text>
              </View>
            ))}
          </Section>
        </>
      )}
    </Page>
  );
}
