import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, rewardsApi , Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Share, TextInput, View } from 'react-native';

import { AccountPage, Badge, EmptyState, PillButton, Section } from '../../components/account/AccountUI';

const input = 'h-12 flex-1 rounded-xl bg-surface-3 px-4 font-jakarta-semibold text-[16px] uppercase tracking-[1px] text-ink';
const date = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

/** A code box with a button: promo codes and a friend's invite code. */
function CodeEntry({ label, placeholder, maxLength, submit }: { label: string; placeholder: string; maxLength: number; submit: (code: string) => Promise<{ message: string }> }) {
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
          className={`h-12 items-center justify-center rounded-xl px-5 ${code.trim().length < 4 ? 'bg-surface-3' : 'bg-brand-navy dark:bg-slate-100'}`}
        >
          {add.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text className={`font-jakarta-bold text-[15px] ${code.trim().length < 4 ? 'text-faint' : 'text-white dark:text-brand-navy'}`}>Add</Text>}
        </Pressable>
      </View>
      {add.error ? <Text className="font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{authErrorMessage(add.error)}</Text> : null}
      {add.data ? <Text className="font-jakarta-semibold text-[13px] text-emerald-700 dark:text-emerald-300">{add.data.message}</Text> : null}
    </View>
  );
}

/**
 * Rewards (Phase 23): points from rides, vouchers from promo codes and invites, and the
 * passenger's own invite code. Rewards are used on the fare sheet when booking, one per ride.
 */
export function RewardsScreen() {
  const rewards = useQuery({ queryKey: ['rewards'], queryFn: rewardsApi.get });
  const data = rewards.data;

  if (rewards.isLoading) {
    return (
      <AccountPage>
        <ActivityIndicator color="#F59E0B" size="large" />
      </AccountPage>
    );
  }
  if (rewards.isError || !data) {
    return (
      <AccountPage>
        <EmptyState icon="cloud-offline-outline" title="Couldn’t load your rewards" body={authErrorMessage(rewards.error)} action={{ label: 'Try again', onPress: () => void rewards.refetch() }} />
      </AccountPage>
    );
  }
  const { points, vouchers, referral } = data;
  const toNext = points.per_block > 0 ? points.per_block - (points.balance % points.per_block) : 0;

  return (
    <AccountPage>
      <View className="gap-1 rounded-2xl bg-brand-navy dark:bg-surface-3 p-5">
        <Text className="font-jakarta-semibold text-[12px] uppercase tracking-[0.8px] text-slate-300">Your points</Text>
        <Text className="font-jakarta-extrabold text-[36px] text-white">{points.balance.toLocaleString('en-PH')}</Text>
        <Text className="font-jakarta text-[14px] leading-5 text-slate-300">
          {points.worth > 0 ? `Worth ₱${points.worth} off your next fares. ` : ''}
          {points.per_ride > 0 ? `You get ${points.per_ride} points for every ride. ` : ''}
          {toNext > 0 && points.per_block > 0 ? `${toNext} more for ₱${points.block_pesos} off.` : ''}
        </Text>
      </View>

      <Section title="Vouchers" footer="Choose a voucher or your points on the fare sheet when you book. One per ride; a cancelled ride gives it back.">
        {vouchers.length === 0 ? (
          <Text className="px-4 py-4 font-jakarta text-[14px] text-muted">No vouchers yet. Add a promo code below, or invite a friend.</Text>
        ) : (
          vouchers.map((v, i) => (
            <View key={v.id} className={`flex-row items-center gap-3 px-4 py-3.5 ${i === vouchers.length - 1 ? '' : 'border-b border-line-soft'}`}>
              <View className="size-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-400/15">
                <Ionicons name={v.source === 'REFERRAL' ? 'gift-outline' : 'pricetag-outline'} size={18} className="text-amber-800 dark:text-amber-300" />
              </View>
              <View className="flex-1">
                <Text className="font-jakarta-bold text-[15px] text-ink">{v.label}</Text>
                <Text className="font-jakarta text-[13px] text-ink-3">{v.description}</Text>
                <Text className="font-jakarta text-[12px] text-muted">Use by {date(v.expires_at)}{v.toda_id ? ' · one TODA only' : ''}</Text>
              </View>
            </View>
          ))
        )}
      </Section>

      <Section title="Add a promo code">
        <CodeEntry label="Promo code" placeholder="e.g. FIESTA20" maxLength={20} submit={rewardsApi.addPromo} />
      </Section>

      <Section
        title="Invite friends"
        footer={`When a friend signs up with your code and finishes their first ride, you both get ₱${referral.reward_pesos} off a ride.`}
      >
        <View className="gap-3 p-4">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="font-jakarta text-[13px] text-muted">Your code</Text>
              <Text selectable className="font-jakarta-extrabold text-[24px] tracking-[2px] text-ink">
                {referral.code}
              </Text>
            </View>
            {referral.invited > 0 && <Badge label={`${referral.rewarded} of ${referral.invited} rode`} tone="emerald" icon="people-outline" />}
          </View>
          <PillButton label="Share my code" onPress={() => void Share.share({ message: referral.share_message })} />
        </View>
      </Section>

      {referral.can_enter_code && (
        <Section title="Got a code from a friend?" footer="Add it before your first ride, within two weeks of signing up.">
          <CodeEntry label="Friend’s invite code" placeholder="e.g. ANAS7K2P" maxLength={10} submit={rewardsApi.enterReferral} />
        </Section>
      )}

      {points.history.length > 0 && (
        <Section title="Points history">
          {points.history.map((h, i) => (
            <View key={`${h.created_at}-${i}`} className={`flex-row items-center px-4 py-3 ${i === points.history.length - 1 ? '' : 'border-b border-line-soft'}`}>
              <View className="flex-1">
                <Text className="font-jakarta-semibold text-[14px] text-ink">{h.note ?? h.reason}</Text>
                <Text className="font-jakarta text-[12px] text-muted">{date(h.created_at)}</Text>
              </View>
              <Text className={`font-jakarta-bold text-[15px] ${h.points >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-ink-3'}`}>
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
