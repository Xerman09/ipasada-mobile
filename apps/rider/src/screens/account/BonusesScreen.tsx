import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, driverApi , Text } from '@itrike/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BadgesSection } from '../../components/account/BadgesSection';
import { Badge, Empty, peso, Section } from '../../components/account/RiderUI';
import { goalLine } from '../../components/driver/BonusCard';
import { useTl } from '../../i18n';

const until = (iso: string | null) =>
  iso ? ` · until ${new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : '';

/** GET /driver/incentives (Phase 22): goals, streaks and boosts running now, and bonuses earned. */
export function BonusesScreen() {
  const tl = useTl();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const incentives = useQuery({ queryKey: ['driver-incentives'], queryFn: driverApi.incentives });
  const data = incentives.data;
  const refresh = () => {
    void incentives.refetch();
    void queryClient.invalidateQueries({ queryKey: ['achievements'] });
  };

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerClassName="gap-6 px-4 pt-4"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      refreshControl={<RefreshControl refreshing={incentives.isRefetching} onRefresh={refresh} tintColor="#F59E0B" />}
    >
      {incentives.isLoading ? (
        <ActivityIndicator color="#F59E0B" size="large" />
      ) : incentives.isError || !data ? (
        <Empty icon="cloud-offline-outline" title={tl('Couldn’t load your bonuses')} body={authErrorMessage(incentives.error)} />
      ) : (
        <>
          <View className="gap-1 rounded-2xl border border-ink/10 bg-surface p-5">
            <Text className="font-jakarta-semibold text-[12px] uppercase tracking-[0.8px] text-muted">{tl('Bonuses this week')}</Text>
            <Text className="font-jakarta-extrabold text-[36px] text-ink">{peso(data.week_total)}</Text>
            <Text className="font-jakarta text-[14px] text-ink-2">{tl('Bonuses from iPasada go to your wallet right away. Bonuses from your TODA are paid in cash.')}</Text>
          </View>

          {data.goals.length === 0 && data.boosts.length === 0 ? (
            <Empty icon="trophy-outline" title={tl('No bonuses right now')} body={tl('When iPasada or your TODA runs a goal or a boost, it shows here and on your home screen.')} />
          ) : null}

          {data.boosts.length > 0 && (
            <Section title={tl('Boosts')} footer={tl('Extra for each passenger you drop off while a boost is on.')}>
              {data.boosts.map((b, i) => (
                <View key={b.id} className={`gap-1 px-4 py-3.5 ${i === data.boosts.length - 1 ? '' : 'border-b border-ink/10'}`}>
                  <View className="flex-row items-center gap-2">
                    <Ionicons name="flash" size={16} className={b.on_now ? 'text-amber-600 dark:text-amber-300' : 'text-muted dark:text-faint'} />
                    <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">{b.name}</Text>
                    <Badge label={b.on_now ? tl('On now') : tl('Not now')} tone={b.on_now ? 'amber' : 'neutral'} />
                  </View>
                  <Text className="ml-6 font-jakarta text-[13px] text-muted">
                    {b.description}
                    {until(b.ends_at)} · {b.funded_by === 'TODA' ? tl('from your TODA') : tl('from iPasada')}
                  </Text>
                </View>
              ))}
            </Section>
          )}

          {data.goals.length > 0 && (
            <Section title={tl('Goals and streaks')} footer={tl('Passengers count when you drop them off. A week runs Monday to Sunday.')}>
              {data.goals.map((g, i) => (
                <View key={g.id} className={`gap-2 px-4 py-3.5 ${i === data.goals.length - 1 ? '' : 'border-b border-ink/10'}`}>
                  <View className="flex-row items-center gap-2">
                    <Ionicons name={g.kind === 'STREAK' ? 'flame-outline' : 'trophy-outline'} size={16} className={g.earned ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-brand-amber'} />
                    <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">{g.name}</Text>
                    {g.earned && <Badge label={tl('Earned')} tone="emerald" icon="checkmark" />}
                  </View>
                  <Text className="font-jakarta-medium text-[14px] text-ink-2">{goalLine(g)}</Text>
                  <View className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}>
                    <View className="h-1.5 rounded-full bg-brand-emerald" style={{ width: `${Math.round((g.done / Math.max(1, g.target)) * 100)}%` }} />
                  </View>
                  <Text className="font-jakarta text-[12px] text-muted">
                    {g.description}
                    {until(g.ends_at)} · {g.funded_by === 'TODA' ? tl('paid by your TODA in cash') : tl('paid to your wallet')}
                  </Text>
                </View>
              ))}
            </Section>
          )}

          <BadgesSection />

          <Section title={tl('Earned')}>
            {data.recent.length === 0 ? (
              <Text className="px-4 py-4 font-jakarta text-[14px] text-muted">{tl('No bonuses earned yet.')}</Text>
            ) : (
              data.recent.map((a, i) => (
                <View key={a.id} className={`flex-row items-center gap-3 px-4 py-3 ${i === data.recent.length - 1 ? '' : 'border-b border-ink/10'}`}>
                  <View className="flex-1">
                    <Text className="font-jakarta-semibold text-[14px] text-ink">{a.name ?? tl('Bonus')}</Text>
                    <Text className="font-jakarta text-[12px] text-muted">
                      {new Date(a.created_at).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ·{' '}
                      {a.funded_by === 'IPASADA' ? tl('in your wallet') : a.paid ? tl('paid by your TODA') : tl('your TODA will pay in cash')}
                    </Text>
                  </View>
                  <Text className="font-jakarta-bold text-[15px] text-emerald-700 dark:text-emerald-300">+{peso(a.amount)}</Text>
                </View>
              ))
            )}
          </Section>
        </>
      )}
    </ScrollView>
  );
}
