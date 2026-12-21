import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, rewardsApi , Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Share, TextInput, View } from 'react-native';

import { AccountPage, Badge, EmptyState, PillButton, Section, Spinner } from '../../components/account/AccountUI';
import { BadgesSection } from '../../components/account/BadgesSection';
import { useTl } from '../../i18n';

const input = 'h-12 flex-1 rounded-xl bg-surface-3 px-4 font-jakarta-semibold text-[16px] uppercase tracking-[1px] text-ink';
const date = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

/** A code box with a button: promo codes and a friend's invite code. */
function CodeEntry({ label, placeholder, maxLength, submit }: { label: string; placeholder: string; maxLength: number; submit: (code: string) => Promise<{ message: string }> }) {
  const tl = useTl();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const add = useMutation({
    mutationFn: () => submit(code.trim()),
    onSuccess: () => {
      setCode('');
      void queryClient.invalidateQueries({ queryKey: ['rewards'] });
    },
  });
  return (
    <View className="gap-2 p-4">
      <View className="flex-row gap-2">
        <TextInput
          value={code}
          onChangeText={(v) => {
            setCode(v);
            add.reset();
          }}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={maxLength}
          accessibilityLabel={label}
          className={input}
        />
        <Pressable
          onPress={() => add.mutate()}
          disabled={code.trim().length < 4 || add.isPending}
          accessibilityRole="button"
          className={`h-12 items-center justify-center rounded-xl px-5 ${code.trim().length < 4 ? 'bg-surface-3' : 'bg-primary'}`}
        >
          {add.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text className={`font-jakarta-bold text-[15px] ${code.trim().length < 4 ? 'text-faint' : 'text-on-primary'}`}>{tl('Add')}</Text>}
        </Pressable>
      </View>
      {add.error ? <Text className="font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{authErrorMessage(add.error)}</Text> : null}
      {add.data ? <Text className="font-jakarta-semibold text-[13px] text-primary">{add.data.message}</Text> : null}
    </View>
  );
}

/**
 * Rewards (Phase 23): points from rides, vouchers from promo codes and invites, and the
 * passenger's own invite code. Rewards are used on the fare sheet when booking, one per ride.
 */
export function RewardsScreen() {
  const tl = useTl();
  const rewards = useQuery({ queryKey: ['rewards'], queryFn: rewardsApi.get });
  const data = rewards.data;

  if (rewards.isLoading) {
    return (
      <AccountPage>
        <Spinner size="large" />
      </AccountPage>
    );
  }
  if (rewards.isError || !data) {
    return (
      <AccountPage>
        <EmptyState icon="cloud-offline-outline" title={tl('Couldn’t load your rewards')} body={authErrorMessage(rewards.error)} action={{ label: tl('Try again'), onPress: () => void rewards.refetch() }} />
      </AccountPage>
    );
  }
  const { points, vouchers, referral } = data;
  const toNext = points.per_block > 0 ? points.per_block - (points.balance % points.per_block) : 0;

  return (
    <AccountPage>
      <View className="gap-1 rounded-2xl bg-primary dark:bg-surface-3 p-5">
        <Text className="font-jakarta-semibold text-[12px] uppercase tracking-[0.8px] text-white/80 dark:text-slate-300">{tl('Your points')}</Text>
        <Text className="font-jakarta-extrabold text-[36px] text-white">{points.balance.toLocaleString('en-PH')}</Text>
        <Text className="font-jakarta text-[14px] leading-5 text-white/80 dark:text-slate-300">
          {points.worth > 0 ? tl('Worth ₱{worth} off your next fares. ', { worth: points.worth }) : ''}
          {points.per_ride > 0 ? tl('You get {per_ride} points for every ride. ', { per_ride: points.per_ride }) : ''}
          {toNext > 0 && points.per_block > 0 ? tl('{toNext} more for ₱{block_pesos} off.', { toNext, block_pesos: points.block_pesos }) : ''}
        </Text>
        {points.expiring ? (
          <View className="mt-2 flex-row items-center gap-2 rounded-xl bg-white/15 px-3 py-2">
            <Ionicons name="time-outline" size={16} color="#ffffff" />
            <Text className="flex-1 font-jakarta-semibold text-[13px] text-white">
              {tl('{points} points expire on {date}. Use them on your next ride.', { points: points.expiring.points.toLocaleString('en-PH'), date: date(points.expiring.on) })}
            </Text>
          </View>
        ) : null}
      </View>

      <Section title={tl('Vouchers')} footer={tl('Choose a voucher or your points on the fare sheet when you book. One per ride; a cancelled ride gives it back.')}>
        {vouchers.length === 0 ? (
          <Text className="px-4 py-4 font-jakarta text-[14px] text-muted">{tl('No vouchers yet. Add a promo code below, or invite a friend.')}</Text>
        ) : (
          vouchers.map((v, i) => (
            <View key={v.id} className={`flex-row items-center gap-3 px-4 py-3.5 ${i === vouchers.length - 1 ? '' : 'border-b border-line-soft'}`}>
              <View className="size-10 items-center justify-center rounded-full bg-gold-tint">
                <Ionicons name={v.source === 'REFERRAL' ? 'gift-outline' : v.source === 'ACHIEVEMENT' ? 'medal-outline' : 'pricetag-outline'} size={18} className="text-gold-icon" />
              </View>
              <View className="flex-1">
                <Text className="font-jakarta-bold text-[15px] text-ink">{v.label}</Text>
                <Text className="font-jakarta text-[13px] text-ink-3">{v.description}</Text>
                <Text className="font-jakarta text-[12px] text-muted">{v.toda_id ? tl('Use by {date} · one TODA only', { date: date(v.expires_at) }) : tl('Use by {date}', { date: date(v.expires_at) })}</Text>
              </View>
            </View>
          ))
        )}
      </Section>

      <BadgesSection />

      <Section title={tl('Add a promo code')}>
        <CodeEntry label={tl('Promo code')} placeholder={tl('e.g. FIESTA20')} maxLength={20} submit={rewardsApi.addPromo} />
      </Section>

      <Section
        title={tl('Invite friends')}
        footer={tl('When a friend signs up with your code and finishes their first ride, you both get ₱{reward_pesos} off a ride.', { reward_pesos: referral.reward_pesos })}
      >
        <View className="gap-3 p-4">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="font-jakarta text-[13px] text-muted">{tl('Your code')}</Text>
              <Text selectable className="font-jakarta-extrabold text-[24px] tracking-[2px] text-ink">
                {referral.code}
              </Text>
            </View>
            {referral.invited > 0 && <Badge label={tl('{rewarded} of {invited} rode', { rewarded: referral.rewarded, invited: referral.invited })} tone="emerald" icon="people-outline" />}
          </View>
          <PillButton label={tl('Share my code')} onPress={() => void Share.share({ message: referral.share_message })} />
        </View>
      </Section>

      {referral.can_enter_code && (
        <Section title={tl('Got a code from a friend?')} footer={tl('Add it before your first ride, within two weeks of signing up.')}>
          <CodeEntry label={tl('Friend’s invite code')} placeholder={tl('e.g. ANAS7K2P')} maxLength={10} submit={rewardsApi.enterReferral} />
        </Section>
      )}

      {points.history.length > 0 && (
        <Section title={tl('Points history')}>
          {points.history.map((h, i) => (
            <View key={`${h.created_at}-${i}`} className={`flex-row items-center px-4 py-3 ${i === points.history.length - 1 ? '' : 'border-b border-line-soft'}`}>
              <View className="flex-1">
                <Text className="font-jakarta-semibold text-[14px] text-ink">{h.reason === 'EXPIRE' ? tl('Expired') : (h.note ?? h.reason)}</Text>
                <Text className="font-jakarta text-[12px] text-muted">{date(h.created_at)}</Text>
              </View>
              <Text className={`font-jakarta-bold text-[15px] ${h.points >= 0 ? 'text-primary' : 'text-ink-3'}`}>
                {h.points >= 0 ? '+' : '−'}
                {Math.abs(h.points)}
              </Text>
            </View>
          ))}
        </Section>
      )}
    </AccountPage>
  );
}
