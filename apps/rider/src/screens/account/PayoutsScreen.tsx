import { authErrorMessage, type DriverPayout, payoutsApi, Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';

import { Badge, Empty, Page, peso, Pill, Section, shortDate } from '../../components/account/RiderUI';
import { msg, useTl } from '../../i18n';

const STATUS: Record<DriverPayout['status'], { label: string; tone: 'neutral' | 'amber' | 'emerald' | 'crimson' }> = {
  READY: { label: msg('Not paid yet'), tone: 'amber' },
  HELD: { label: msg('On hold'), tone: 'crimson' },
  PAID: { label: msg('Confirm it'), tone: 'amber' },
  CONFIRMED: { label: msg('Received'), tone: 'emerald' },
  DISPUTED: { label: msg('Being checked'), tone: 'crimson' },
};

/** The TODA says it paid: the driver confirms, or says the cash never came. */
function Confirm({ payout }: { payout: DriverPayout }) {
  const tl = useTl();
  const queryClient = useQueryClient();
  const [missing, setMissing] = useState(false);
  const [note, setNote] = useState('');
  const answer = useMutation({
    mutationFn: (received: boolean) => (received ? payoutsApi.confirm(payout.id) : payoutsApi.dispute(payout.id, note.trim())),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['payouts'] }),
  });

  return (
    <View className="gap-3 rounded-2xl border border-brand-amber/60 bg-surface p-5">
      <Text className="font-jakarta-bold text-[17px] text-ink">{tl('Did you get {amount} in cash?', { amount: peso(payout.amount) })}</Text>
      <Text className="font-jakarta text-[14px] leading-5 text-ink-2">
        {tl('Your TODA marked it as paid on {date}. Confirm only after you have counted the cash.', { date: payout.paid_at ? shortDate(payout.paid_at) : '' })}
      </Text>
      {missing ? (
        <>
          <TextInput
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={500}
            placeholder={tl('What happened? For example: I got only ₱100.')}
            placeholderTextColor="#94A3B8"
            accessibilityLabel={tl('What happened?')}
            className="min-h-20 rounded-xl border border-ink/15 px-4 py-3 font-jakarta-medium text-[15px] text-ink"
          />
          <Pill label={answer.isPending ? tl('Please wait…') : tl('Send to iPasada')} variant="danger" onPress={() => answer.mutate(false)} disabled={note.trim().length < 5 || answer.isPending} />
          <Pill label={tl('Back')} variant="secondary" onPress={() => setMissing(false)} />
        </>
      ) : (
        <>
          <Pill label={answer.isPending ? tl('Please wait…') : tl('Yes, I got it')} onPress={() => answer.mutate(true)} disabled={answer.isPending} />
          <Pill label={tl('No, or the amount is wrong')} variant="secondary" onPress={() => setMissing(true)} disabled={answer.isPending} />
        </>
      )}
      {answer.error ? <Text className="font-jakarta text-[13px] text-red-600 dark:text-red-300">{authErrorMessage(answer.error)}</Text> : null}
    </View>
  );
}

/**
 * Phase 45.8: fares passengers paid by Pitaka, GCash or Maya, given to the driver in cash every
 * week by the TODA. Shows the next payout, what waits to be confirmed, and past ones.
 */
export function PayoutsScreen() {
  const tl = useTl();
  const payouts = useQuery({ queryKey: ['payouts'], queryFn: payoutsApi.get });

  if (payouts.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  if (!payouts.data) {
    return (
      <Page>
        <Empty icon="cloud-offline-outline" title={authErrorMessage(payouts.error)} body="" />
        <Pill label={tl('Try again')} variant="secondary" onPress={() => payouts.refetch()} />
      </Page>
    );
  }
  const { enabled, next, payouts: list } = payouts.data;
  const ready = list.filter((p) => p.status === 'READY' && p.amount > 0);

  return (
    <Page>
      {list.filter((p) => p.status === 'PAID').map((p) => (
        <Confirm key={p.id} payout={p} />
      ))}

      {ready.map((p) => (
        <View key={p.id} className="gap-1 rounded-2xl bg-surface p-5">
          <Text className="font-jakarta-medium text-[13px] text-muted">{tl('Ready to collect')}</Text>
          <Text className="font-jakarta-extrabold text-[32px] text-ink">{peso(p.amount)}</Text>
          <Text className="font-jakarta text-[14px] leading-5 text-ink-2">
            {p.at_toda ? tl('Your TODA has the cash. Collect it from your president.') : tl('iPasada is sending the cash to your TODA. We will tell you when it is there.')}
          </Text>
        </View>
      ))}

      {enabled && (
        <View className="gap-1 rounded-2xl bg-surface p-5">
          <Text className="font-jakarta-medium text-[13px] text-muted">{tl('This week so far')}</Text>
          <Text className="font-jakarta-extrabold text-[32px] text-ink">{peso(next.amount)}</Text>
          <Text className="font-jakarta text-[14px] leading-5 text-ink-2">{tl('Paid in cash through your TODA in the week of {date}.', { date: shortDate(next.date) })}</Text>
        </View>
      )}

      <Section
        title={tl('Payouts')}
        footer={tl('Fares passengers pay by Pitaka, GCash or Maya, less commission you owe. What you do not collect moves to the next week.')}
      >
        {list.length === 0 ? (
          <Empty icon="cash-outline" title={tl('No payouts yet')} body={tl('When a passenger pays in the app, the fare comes to you in cash the next week.')} />
        ) : (
          list.map((p, i) => (
            <View key={p.id} className={`gap-1 px-4 py-3.5 ${i === list.length - 1 ? '' : 'border-b border-ink/10'}`}>
              <View className="flex-row items-center gap-3">
                <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">
                  {shortDate(p.period_from)} – {shortDate(p.period_to)}
                </Text>
                <Text className="font-jakarta-bold text-[15px] text-ink">{peso(p.amount)}</Text>
              </View>
              <Badge label={tl(STATUS[p.status].label)} tone={STATUS[p.status].tone} />
              {p.carried > 0 && <Text className="font-jakarta text-[13px] text-muted">{tl('{carried} is from an earlier week.', { carried: peso(p.carried) })}</Text>}
              {p.status === 'HELD' && <Text className="font-jakarta text-[13px] leading-5 text-ink-2">{tl('iPasada is checking your account first. Contact support to ask why.')}</Text>}
              {p.status === 'DISPUTED' && <Text className="font-jakarta text-[13px] leading-5 text-ink-2">{tl('You said: {note}', { note: p.dispute_note ?? '' })}</Text>}
            </View>
          ))
        )}
      </Section>
    </Page>
  );
}
