import Ionicons from '@expo/vector-icons/Ionicons';
import { driverApi, type IncentiveGoal } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

/** "3 more passengers for today's ₱50 bonus", or the streak so far. */
export function goalLine(g: IncentiveGoal): string {
  const amount = `₱${g.amount % 1 === 0 ? g.amount.toFixed(0) : g.amount.toFixed(2)}`;
  if (g.earned) return `${amount} earned${g.kind === 'STREAK' ? ' for your streak' : g.period === 'WEEK' ? ' this week' : ' today'}`;
  const more = `${g.remaining} more passenger${g.remaining === 1 ? '' : 's'}`;
  if (g.kind === 'STREAK') {
    const run = g.streak_run ?? 0;
    return `Day ${Math.min(run + (g.remaining === 0 ? 0 : 1), g.streak_days ?? 1)} of ${g.streak_days}: ${g.remaining === 0 ? 'today counts' : `${more} today`} for ${amount}`;
  }
  return `${more} for ${g.period === 'WEEK' ? 'this week’s' : 'today’s'} ${amount} bonus`;
}

/**
 * The dashboard's bonus card (Phase 22): the nearest goal, and any boost that is on now. Hidden
 * when there are no bonuses running for this driver.
 */
export function BonusCard() {
  const router = useRouter();
  const incentives = useQuery({ queryKey: ['driver-incentives'], queryFn: driverApi.incentives, refetchInterval: 60_000 });
  const data = incentives.data;
  if (!data || (data.goals.length === 0 && data.boosts.length === 0)) return null;

  const open = data.goals.filter((g) => !g.earned).sort((a, b) => a.remaining - b.remaining);
  const goal = open[0] ?? data.goals[0];
  const boost = data.boosts.find((b) => b.on_now);

  return (
    <Pressable
      onPress={() => router.push('/me/bonuses')}
      accessibilityRole="button"
      accessibilityLabel="Open your bonuses"
      className="gap-3 rounded-2xl border border-ink/10 bg-surface p-4"
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-semibold uppercase tracking-wide text-muted">Bonuses</Text>
        {data.week_total > 0 && <Text className="text-xs font-semibold text-emerald-700 dark:text-brand-emerald">₱{data.week_total.toFixed(2)} this week</Text>}
      </View>
      {boost && (
        <View className="flex-row items-center gap-2 rounded-xl px-3 py-2" style={{ backgroundColor: 'rgba(245,158,11,0.15)' }}>
          <Ionicons name="flash" size={16} className="text-amber-600 dark:text-amber-300" />
          <Text className="flex-1 text-sm font-semibold text-amber-700 dark:text-amber-200">
            {boost.name}: +₱{boost.amount.toFixed(boost.amount % 1 === 0 ? 0 : 2)} per passenger now
          </Text>
        </View>
      )}
      {goal && (
        <View className="gap-2">
          <Text className="text-base font-semibold text-ink">{goalLine(goal)}</Text>
          <View className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
            <View className="h-2 rounded-full bg-brand-emerald" style={{ width: `${Math.round((goal.done / Math.max(1, goal.target)) * 100)}%` }} />
          </View>
          <Text className="text-xs text-muted">
            {goal.name} · {goal.done}/{goal.target}
            {open.length > 1 ? ` · ${open.length - 1} more bonus${open.length - 1 === 1 ? '' : 'es'}` : ''}
          </Text>
        </View>
      )}
      <Text className="text-sm font-semibold text-amber-700 dark:text-brand-amber">See all bonuses ›</Text>
    </Pressable>
  );
}
