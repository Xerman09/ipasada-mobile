import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, type Pitaka, pitakaApi, type PitakaEntry, rewardsApi, Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { AccountPage, ConfirmSheet, EmptyState, type IconName, PillButton, Row, Section, SoonNote, Spinner } from '../../components/account/AccountUI';
import { msg, useTl } from '../../i18n';

type Method = 'GCASH' | 'MAYA';
const METHOD: Record<Method, string> = { GCASH: 'GCash', MAYA: 'Maya' };
const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (iso: string) => new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const ENTRY: Record<PitakaEntry['type'], { label: string; icon: IconName }> = {
  TOP_UP: { label: msg('Top-up'), icon: 'add-circle-outline' },
  RIDE_FARE: { label: msg('Ride fare'), icon: 'car-outline' },
  REFUND: { label: msg('Refund'), icon: 'arrow-undo-outline' },
  CREDIT: { label: msg('Added by iPasada'), icon: 'gift-outline' },
  DEBIT: { label: msg('Taken back by iPasada'), icon: 'construct-outline' },
  FORFEIT: { label: msg('Closed account'), icon: 'close-circle-outline' },
};

/** An amount or a way to pay, picked one at a time. */
function Choice({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      className={`min-h-12 flex-1 basis-[22%] items-center justify-center rounded-xl border px-2 ${on ? 'border-primary bg-primary' : 'border-line-strong bg-surface'}`}
    >
      <Text className={`font-jakarta-semibold text-[15px] ${on ? 'text-on-primary' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}

/**
 * Top up by GCash or Maya. The passenger agrees that the money can't be cashed out before every
 * top-up (the server refuses it otherwise). The balance changes once the payment is confirmed.
 */
function TopUp({ topup, waiting, onStarted }: { topup: Pitaka['topup']; waiting: boolean; onStarted: (id: string) => void }) {
  const tl = useTl();
  const [amount, setAmount] = useState<number | null>(null);
  const [method, setMethod] = useState<Method>(topup.methods[0] ?? 'GCASH');
  const [confirming, setConfirming] = useState(false);
  const start = useMutation({
    mutationFn: () => pitakaApi.topUp(amount!, method),
    onSuccess: ({ topup: started, checkout_url }) => {
      onStarted(started.id);
      if (checkout_url) void Linking.openURL(checkout_url);
    },
    onSettled: () => setConfirming(false),
  });

  return (
    <Section title={tl('Top up')} footer={tl('Pitaka money pays for iPasada rides only. It can’t be cashed out.')}>
      <View className="gap-3 p-4">
        <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel={tl('Amount')}>
          {topup.amounts.map((a) => (
            <Choice key={a} label={`₱${a.toLocaleString('en-PH')}`} on={amount === a} onPress={() => setAmount(a)} />
          ))}
        </View>
        <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel={tl('Pay with')}>
          {topup.methods.map((m) => (
            <Choice key={m} label={METHOD[m]} on={method === m} onPress={() => setMethod(m)} />
          ))}
        </View>
        {start.error ? <Text className="font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{authErrorMessage(start.error)}</Text> : null}
        {waiting && <Text className="font-jakarta-semibold text-[13px] text-ink-3">{tl('Waiting for GCash or Maya to confirm your top-up…')}</Text>}
        <PillButton label={tl('Top up')} onPress={() => (start.reset(), setConfirming(true))} disabled={amount === null || start.isPending} />
      </View>
      <ConfirmSheet
        visible={confirming}
        title={tl('Top up {amount}?', { amount: peso(amount ?? 0) })}
        body={tl('This money can only pay for iPasada rides. It can’t be cashed out or sent to anyone else.')}
        confirmLabel={tl('Continue to {method}', { method: METHOD[method] })}
        cancelLabel={tl('Cancel')}
        busy={start.isPending}
        onConfirm={() => start.mutate()}
        onCancel={() => setConfirming(false)}
      />
    </Section>
  );
}

/** Phase 45.3: the Pitaka balance, top-up, points and vouchers, and where the money went. */
export function PitakaScreen() {
  const tl = useTl();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [topupId, setTopupId] = useState<string | null>(null);
  const topup = useQuery({
    queryKey: ['pitaka-topup', topupId],
    queryFn: () => pitakaApi.topUpStatus(topupId!),
    enabled: topupId !== null,
    refetchInterval: (q) => (q.state.data && q.state.data.status !== 'PENDING' ? false : 4000),
  });
  const status = topupId ? (topup.data?.status ?? 'PENDING') : null;
  const pitaka = useQuery({ queryKey: ['pitaka'], queryFn: pitakaApi.get });
  const rewards = useQuery({ queryKey: ['rewards'], queryFn: rewardsApi.get, staleTime: 60_000 });

  // A confirmed top-up changes the balance here and on the fare sheet.
  useEffect(() => {
    if (status !== 'PAID') return;
    void queryClient.invalidateQueries({ queryKey: ['pitaka'] });
    void queryClient.invalidateQueries({ queryKey: ['fare-estimate'] });
  }, [status, queryClient]);

  if (pitaka.isLoading) {
    return (
      <AccountPage>
        <Spinner size="large" />
      </AccountPage>
    );
  }
  const data = pitaka.data;
  if (!data) {
    return (
      <AccountPage>
        <EmptyState icon="cloud-offline-outline" title={tl('Couldn’t load your Pitaka')} body={authErrorMessage(pitaka.error)} action={{ label: tl('Try again'), onPress: () => void pitaka.refetch() }} />
      </AccountPage>
    );
  }

  return (
    <AccountPage>
      <View className="gap-1 rounded-2xl bg-primary p-5 dark:bg-surface-3">
        <Text className="font-jakarta-semibold text-[12px] uppercase tracking-[0.8px] text-white/80 dark:text-slate-300">{tl('Pitaka balance')}</Text>
        <Text className="font-jakarta-extrabold text-[36px] text-white">{peso(data.available)}</Text>
        {data.held > 0 && <Text className="font-jakarta text-[14px] leading-5 text-white/80 dark:text-slate-300">{tl('{held} more is set aside for a ride you booked.', { held: peso(data.held) })}</Text>}
      </View>

      {status === 'PAID' && (
        <View className="flex-row items-center gap-2 px-1" accessibilityRole="alert">
          <Ionicons name="checkmark-circle" size={18} className="text-primary" />
          <Text className="flex-1 font-jakarta-semibold text-[14px] text-ink">{tl('Top-up received. You can use it now.')}</Text>
        </View>
      )}
      {status === 'FAILED' && <Text className="px-1 font-jakarta-semibold text-[14px] text-brand-crimson dark:text-red-400">{tl('That top-up didn’t go through. Nothing was added.')}</Text>}

      {data.is_frozen ? (
        <SoonNote>{tl('Your Pitaka is paused while iPasada checks it. Your money is safe. Contact support to ask why.')}</SoonNote>
      ) : !data.enabled ? (
        <SoonNote>{tl('Pitaka is off for now. Your balance is kept.')}</SoonNote>
      ) : data.topup.enabled ? (
        <TopUp topup={data.topup} waiting={status === 'PENDING'} onStarted={setTopupId} />
      ) : (
        <SoonNote>{tl('Top-up is not available yet. Refunds from iPasada go here, and you can pay rides with them.')}</SoonNote>
      )}

      <Section>
        <Row
          icon="gift-outline"
          title={tl('Points and vouchers')}
          subtitle={rewards.data ? tl('{points} points · {n} vouchers', { points: rewards.data.points.balance, n: rewards.data.vouchers.length }) : null}
          onPress={() => router.push('/me/rewards')}
          last
        />
      </Section>

      <Section title={tl('History')} footer={data.entries.length > 0 ? tl('Shows the last 30.') : undefined}>
        {data.entries.length === 0 ? (
          <Text className="px-4 py-4 font-jakarta text-[14px] text-muted">{tl('Nothing yet. Top-ups, refunds and rides paid with Pitaka show here.')}</Text>
        ) : (
          data.entries.map((e, i) => (
            <Row
              key={e.id}
              icon={ENTRY[e.type]?.icon ?? 'wallet-outline'}
              title={ENTRY[e.type] ? tl(ENTRY[e.type].label) : e.description}
              subtitle={when(e.created_at)}
              value={`${e.amount < 0 ? '−' : '+'}${peso(Math.abs(e.amount))}`}
              last={i === data.entries.length - 1}
            />
          ))
        )}
      </Section>
    </AccountPage>
  );
}
