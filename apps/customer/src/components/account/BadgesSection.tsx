import Ionicons from '@expo/vector-icons/Ionicons';
import { type Achievement, achievementsApi, badgeIcon, Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Modal, ScrollView, View } from 'react-native';

import { useTl } from '../../i18n';
import { Badge, PillButton, Section } from './AccountUI';

function BadgeRow({ badge, last }: { badge: Achievement; last: boolean }) {
  const tl = useTl();
  const earned = badge.earned_at !== null;
  const started = !earned && badge.progress > 0;
  return (
    <View className={`flex-row items-start gap-3 px-4 py-3.5 ${last ? '' : 'border-b border-line-soft'}`}>
      <View className={`size-10 items-center justify-center rounded-full ${earned ? 'bg-gold-tint' : 'bg-surface-3'}`}>
        <Ionicons name={badgeIcon(badge.icon)} size={18} className={earned ? 'text-gold-icon' : 'text-faint'} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className={`font-jakarta-bold text-[15px] ${earned ? 'text-ink' : 'text-ink-3'}`}>{badge.name}</Text>
        <Text className="font-jakarta text-[13px] leading-[18px] text-muted">{badge.description}</Text>
        {badge.reward ? (
          <Text className="font-jakarta-semibold text-[13px] text-ink-3">
            {badge.reward_status === 'PENDING' ? tl('{reward}, coming next month', { reward: badge.reward }) : tl('Reward: {reward}', { reward: badge.reward })}
          </Text>
        ) : null}
        {started ? (
          <View className="mt-1.5 gap-1">
            <View className="h-1.5 overflow-hidden rounded-full bg-surface-3">
              <View className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.round((badge.progress / Math.max(1, badge.target)) * 100)}%` }} />
            </View>
            <Text className="font-jakarta text-[12px] text-muted">{tl('{progress} of {target}', { progress: badge.progress.toLocaleString('en-PH'), target: badge.target.toLocaleString('en-PH') })}</Text>
          </View>
        ) : null}
      </View>
      {earned ? <Badge label={tl('Earned')} tone="emerald" icon="checkmark" /> : started ? null : <Ionicons name="lock-closed-outline" size={16} className="mt-1 text-faint" accessibilityLabel={tl('Not started')} />}
    </View>
  );
}

/** A short "you earned it" card. It pops in, or simply appears when the phone reduces motion. */
function Celebration({ badges, onClose }: { badges: Achievement[]; onClose: () => void }) {
  const tl = useTl();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let closed = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || closed) return;
      scale.setValue(0.85);
      Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    });
    return () => {
      closed = true;
    };
  }, [scale]);
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/40 px-6" accessibilityViewIsModal>
        <Animated.View style={{ transform: [{ scale }], width: '100%', maxWidth: 360, maxHeight: '80%' }}>
          <View className="gap-5 rounded-3xl bg-surface p-6">
            <Text accessibilityRole="header" className="text-center font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-ink">
              {badges.length === 1 ? tl('You earned a badge!') : tl('You earned {n} badges!', { n: badges.length })}
            </Text>
            <ScrollView className="shrink grow-0" contentContainerClassName="gap-5">
              {badges.map((b) => (
                <View key={b.id} className="items-center gap-1">
                  <View className="mb-1 size-16 items-center justify-center rounded-full bg-gold-tint">
                    <Ionicons name={badgeIcon(b.icon)} size={30} className="text-gold-icon" />
                  </View>
                  <Text className="text-center font-jakarta-bold text-[17px] text-ink">{b.name}</Text>
                  {b.reward ? (
                    <Text className="text-center font-jakarta text-[14px] text-ink-3">
                      {b.reward_status === 'PENDING' ? tl('{reward}, coming next month', { reward: b.reward }) : tl('You got {reward}.', { reward: b.reward })}
                    </Text>
                  ) : null}
                </View>
              ))}
            </ScrollView>
            <PillButton label={tl('Nice!')} onPress={onClose} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Badges on the Rewards screen (Phase 42): earned first, then in progress, then not started. Hidden while the server has them off. */
export function BadgesSection() {
  const tl = useTl();
  const queryClient = useQueryClient();
  const [closed, setClosed] = useState(false);
  const { data } = useQuery({ queryKey: ['achievements'], queryFn: achievementsApi.get });
  const seen = useMutation({
    mutationFn: achievementsApi.markSeen,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['achievements'] }),
  });
  if (!data?.enabled || data.badges.length === 0) return null;

  const rank = (b: Achievement) => (b.earned_at ? 0 : b.progress > 0 ? 1 : 2);
  const badges = [...data.badges].sort((a, b) => rank(a) - rank(b));
  const fresh = badges.filter((b) => b.is_new);
  return (
    <>
      <Section title={tl('Badges')} footer={tl('{earned} of {total} earned. Badges come from your completed rides.', { earned: data.earned, total: badges.length })}>
        {badges.map((b, i) => (
          <BadgeRow key={b.id} badge={b} last={i === badges.length - 1} />
        ))}
      </Section>
      {fresh.length > 0 && !closed ? (
        <Celebration
          badges={fresh}
          onClose={() => {
            setClosed(true);
            seen.mutate();
          }}
        />
      ) : null}
    </>
  );
}
