import Ionicons from '@expo/vector-icons/Ionicons';
import { type Achievement, achievementsApi, badgeIcon, Text } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { View } from 'react-native';

import { useTl } from '../../i18n';
import { Badge, Section } from './RiderUI';

/**
 * Driver badges on the Bonuses screen (Phase 42): earned first, then in progress, then not started.
 * A new badge only shows a "New" tag here: no pop-up, since the driver may be on the road.
 */
export function BadgesSection() {
  const tl = useTl();
  const { data } = useQuery({ queryKey: ['achievements'], queryFn: achievementsApi.get });
  const hasNew = data?.badges.some((b) => b.is_new) ?? false;
  useEffect(() => {
    // The tag stays while this screen is open and is gone the next time.
    if (hasNew) achievementsApi.markSeen().catch(() => undefined);
  }, [hasNew]);
  if (!data?.enabled || data.badges.length === 0) return null;

  const rank = (b: Achievement) => (b.earned_at ? 0 : b.progress > 0 ? 1 : 2);
  const badges = [...data.badges].sort((a, b) => rank(a) - rank(b));
  return (
    <Section title={tl('Badges')} footer={tl('{earned} of {total} earned. Rewards go to your wallet. At most 2 rides a day with the same passenger count.', { earned: data.earned, total: badges.length })}>
      {badges.map((b, i) => {
        const earned = b.earned_at !== null;
        const started = !earned && b.progress > 0;
        return (
          <View key={b.id} className={`flex-row items-start gap-3 px-4 py-3.5 ${i === badges.length - 1 ? '' : 'border-b border-ink/10'}`}>
            <View className={`size-10 items-center justify-center rounded-full ${earned ? 'bg-brand-amber/20' : 'bg-ink/10'}`}>
              <Ionicons name={badgeIcon(b.icon)} size={18} className={earned ? 'text-amber-600 dark:text-brand-amber' : 'text-muted dark:text-faint'} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className={`font-jakarta-semibold text-[15px] ${earned ? 'text-ink' : 'text-ink-2'}`}>{b.name}</Text>
              <Text className="font-jakarta text-[13px] leading-[18px] text-muted">{b.description}</Text>
              {b.reward ? (
                <Text className="font-jakarta-semibold text-[13px] text-ink-2">
                  {b.reward_status === 'PENDING' ? tl('{reward}, coming next month', { reward: b.reward }) : tl('Reward: {reward}', { reward: b.reward })}
                </Text>
              ) : null}
              {started ? (
                <View className="mt-1.5 gap-1">
                  <View className="h-1.5 overflow-hidden rounded-full bg-ink/10">
                    <View className="h-1.5 rounded-full bg-brand-emerald" style={{ width: `${Math.round((b.progress / Math.max(1, b.target)) * 100)}%` }} />
                  </View>
                  <Text className="font-jakarta text-[12px] text-muted">{tl('{progress} of {target}', { progress: b.progress.toLocaleString('en-PH'), target: b.target.toLocaleString('en-PH') })}</Text>
                </View>
              ) : null}
            </View>
            {b.is_new ? (
              <Badge label={tl('New')} tone="amber" icon="sparkles" />
            ) : earned ? (
              <Badge label={tl('Earned')} tone="emerald" icon="checkmark" />
            ) : started ? null : (
              <Ionicons name="lock-closed-outline" size={16} className="mt-1 text-muted dark:text-faint" accessibilityLabel={tl('Not started')} />
            )}
          </View>
        );
      })}
    </Section>
  );
}
