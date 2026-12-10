import { authErrorMessage, driverApi, Text, type Wallet } from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';

import { useT } from '../../i18n';
import { Pill, peso } from './RiderUI';

const LABEL = { GCASH: 'GCash', MAYA: 'Maya' } as const;
const QUICK = [100, 200, 500];

/**
 * Phase 33.5: top up the credit wallet by GCash or Maya, next to cash at the TODA. Opens the
 * gateway's checkout; the wallet is credited when the gateway confirms, and the wallet screen
 * refreshes while a top-up is waiting.
 */
export function TopUpCard({ online }: { online: NonNullable<Wallet['online_top_up']> }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('200');
  const [method, setMethod] = useState<'GCASH' | 'MAYA'>(online.methods[0] ?? 'GCASH');
  const value = Number(amount);
  const valid = Number.isFinite(value) && value >= online.min && value <= online.max;

  const topUp = useMutation({
    mutationFn: () => driverApi.topUp(value, method),
    onSuccess: ({ checkout_url }) => {
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      if (checkout_url) void Linking.openURL(checkout_url);
    },
  });

  return (
    <View className="gap-3 rounded-2xl bg-surface p-5">
      <Text className="font-jakarta-bold text-[17px] text-ink">{t('wallet.topup.title')}</Text>
      <Text className="font-jakarta-medium text-[13px] text-muted">{t('wallet.topup.amount', { min: online.min, max: online.max })}</Text>
      <TextInput
        value={amount}
        onChangeText={(v) => setAmount(v.replace(/[^0-9.]/g, ''))}
        keyboardType="decimal-pad"
        accessibilityLabel={t('wallet.topup.amount', { min: online.min, max: online.max })}
        className="rounded-xl border border-ink/15 px-4 py-3 font-jakarta-bold text-xl text-ink"
      />
      <View className="flex-row gap-2">
        {QUICK.map((q) => (
          <Pressable key={q} onPress={() => setAmount(String(q))} accessibilityRole="button" className={`flex-1 items-center rounded-full border py-2 ${value === q ? 'border-brand-amber bg-brand-amber/15' : 'border-ink/15'}`}>
            <Text className="font-jakarta-semibold text-[14px] text-ink">{peso(q)}</Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-row gap-2" accessibilityRole="radiogroup">
        {online.methods.map((m) => (
          <Pressable
            key={m}
            onPress={() => setMethod(m)}
            accessibilityRole="radio"
            accessibilityState={{ checked: method === m }}
            className={`flex-1 items-center rounded-xl border py-2.5 ${method === m ? 'border-brand-navy bg-brand-navy dark:border-brand-amber dark:bg-brand-amber' : 'border-ink/15'}`}
          >
            <Text className={`font-jakarta-semibold text-[14px] ${method === m ? 'text-white dark:text-brand-navy' : 'text-ink'}`}>{LABEL[m]}</Text>
          </Pressable>
        ))}
      </View>
      {!valid && amount !== '' && <Text className="font-jakarta text-[13px] text-red-600 dark:text-red-300">{t('wallet.topup.range', { min: online.min, max: online.max })}</Text>}
      {topUp.isError && <Text className="font-jakarta text-[13px] text-red-600 dark:text-red-300">{authErrorMessage(topUp.error)}</Text>}
      <Pill label={t('wallet.topup.pay', { method: LABEL[method] })} onPress={() => topUp.mutate()} disabled={!valid || topUp.isPending} />
      <Text className="font-jakarta text-[13px] text-muted">{t('wallet.topup.cash')}</Text>
    </View>
  );
}
