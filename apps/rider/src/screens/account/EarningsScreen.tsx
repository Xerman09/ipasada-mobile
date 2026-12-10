import { authErrorMessage, driverApi , Text } from '@itrike/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';

import { Empty, Page, peso, Pill, Section, shortDate } from '../../components/account/RiderUI';
import { useTl } from '../../i18n';

/**
 * The yearly summary (Phase 22): month by month, for BIR or a loan application. "Open summary"
 * gets a 30-minute link and opens it in the phone's browser to print, save as PDF or download.
 */
function YearSummary() {
  const tl = useTl();
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const summary = useQuery({ queryKey: ['driver-earnings-year', year], queryFn: () => driverApi.earningsYear(year) });
  const open = useMutation({
    mutationFn: () => driverApi.earningsYearLink(year),
    onSuccess: (link) => void Linking.openURL(link.url),
  });
  const t = summary.data?.totals;

  return (
    <Section title={tl('Yearly summary')} footer={tl('A record of your trips in iPasada for BIR or a loan application. It is not an official BIR form.')}>
      <View className="gap-3 p-4">
        <View className="flex-row gap-2" accessibilityRole="tablist">
          {[thisYear, thisYear - 1].map((y) => (
            <Pressable
              key={y}
              onPress={() => setYear(y)}
              accessibilityRole="tab"
              accessibilityState={{ selected: y === year }}
              className={`h-10 flex-1 items-center justify-center rounded-full ${y === year ? 'bg-brand-amber' : 'border border-ink/15'}`}
            >
              <Text className={`font-jakarta-bold text-[14px] ${y === year ? 'text-brand-navy' : 'text-ink-2'}`}>{y}</Text>
            </Pressable>
          ))}
        </View>
        {summary.isLoading ? (
          <ActivityIndicator color="#F59E0B" />
        ) : t ? (
          <Text className="font-jakarta text-[14px] leading-5 text-ink-2">
            {tl('{passengers} passengers · fares {fares} · commission {commission} · bonuses {bonus} ·', { passengers: t.passengers, fares: peso(t.fares), commission: peso(t.commission), bonus: peso(t.bonus) })}{' '}
            <Text className="font-jakarta-bold text-ink">{tl('kept {kept}', { kept: peso(t.kept) })}</Text>
          </Text>
        ) : null}
        {open.error ? <Text className="font-jakarta text-[13px] text-red-600 dark:text-red-300">{authErrorMessage(open.error)}</Text> : null}
        <Pill label={open.isPending ? tl('Opening…') : tl('Open {year} summary', { year })} onPress={() => open.mutate()} disabled={open.isPending} variant="secondary" />
      </View>
    </Section>
  );
}

/** GET /driver/earnings: fares collected, commission taken from the wallet, bonuses and what was kept, per day. */
export function EarningsScreen() {
  const tl = useTl();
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
            <Text className={`font-jakarta-bold text-[14px] ${d === days ? 'text-brand-navy' : 'text-ink-2'}`}>{tl('Last {value} days', { value: d })}</Text>
          </Pressable>
        ))}
      </View>

      {earnings.isLoading ? (
        <ActivityIndicator color="#F59E0B" size="large" />
      ) : earnings.isError || !data ? (
        <Empty icon="cloud-offline-outline" title={tl('Couldn’t load your earnings')} body={authErrorMessage(earnings.error)} />
      ) : (
        <>
          <View className="gap-1 rounded-2xl border border-ink/10 bg-surface p-5">
            <Text className="font-jakarta-semibold text-[12px] uppercase tracking-[0.8px] text-muted">{tl('You kept')}</Text>
            <Text className="font-jakarta-extrabold text-[36px] text-ink">{peso(data.totals.kept)}</Text>
            <Text className="font-jakarta text-[14px] text-ink-2">
              {tl(data.totals.passengers === 1 ? '{fares} in fares from 1 passenger, less {commission} commission' : '{fares} in fares from {passengers} passengers, less {commission} commission', { fares: peso(data.totals.fares), passengers: data.totals.passengers, commission: peso(data.totals.commission) })}
              {data.totals.bonus > 0 ? tl(', plus {bonus} in bonuses', { bonus: peso(data.totals.bonus) }) : ''}
            </Text>
          </View>

          <Section title={tl('Day by day')} footer={tl('Fares are what passengers paid you. Commission was taken from your credit wallet after each trip. Bonuses are goals, streaks and boosts.')}>
            {data.by_day.map((d, i) => (
              <View key={d.day} className={`gap-2 px-4 py-3 ${i === data.by_day.length - 1 ? '' : 'border-b border-ink/10'}`}>
                <View className="flex-row items-center justify-between">
                  <Text className="font-jakarta-semibold text-[14px] text-ink">{shortDate(d.day)}</Text>
                  <Text className={`font-jakarta-bold text-[15px] ${d.kept > 0 ? 'text-ink' : 'text-faint'}`}>{peso(d.kept)}</Text>
                </View>
                <View className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}>
                  <View className="h-1.5 rounded-full bg-brand-emerald" style={{ width: `${Math.max(0, (d.kept / best) * 100)}%` }} />
                </View>
                <Text className="font-jakarta text-[12px] text-muted">
                  {tl(d.passengers === 1 ? '1 passenger · fares {fares} · commission {commission}' : '{passengers} passengers · fares {fares} · commission {commission}', { passengers: d.passengers, fares: peso(d.fares), commission: peso(d.commission) })}
                  {d.bonus > 0 ? tl(' · bonus {bonus}', { bonus: peso(d.bonus) }) : ''}
                </Text>
              </View>
            ))}
          </Section>
        </>
      )}

      <YearSummary />
    </Page>
  );
}
