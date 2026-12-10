import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, driverApi , Text } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, View } from 'react-native';

import { Badge, Empty, Page, peso, Pill, Section, shortDate } from '../../components/account/RiderUI';
import { TopUpCard } from '../../components/account/TopUpCard';
import { msg, useT, useTl } from '../../i18n';

const TYPE_LABEL: Record<string, string> = {
  TOPUP: msg('Top-up'),
  COMMISSION: msg('Commission'),
  EARNING: msg('Earning'),
  PENALTY: msg('Penalty'),
  REFUND: msg('Refund'),
  INCENTIVE: msg('Bonus'),
};

/**
 * The wallet and its last 20 movements. Changes made by iPasada staff in the portal (a wrong
 * commission fixed, a goodwill credit) are marked and show the reason they gave.
 */
export function WalletScreen() {
  const tl = useTl();
  const t = useT();
  // Refreshes while a GCash / Maya top-up waits for the gateway to confirm it.
  const wallet = useQuery({ queryKey: ['wallet'], queryFn: driverApi.wallet, refetchInterval: (q) => (q.state.data?.pending_top_ups?.length ? 5000 : false) });

  if (wallet.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  if (!wallet.data) {
    return (
      <Page>
        <Empty icon="cloud-offline-outline" title={authErrorMessage(wallet.error)} body="" />
        <Pill label={t('common.retry')} variant="secondary" onPress={() => wallet.refetch()} />
      </Page>
    );
  }

  const w = wallet.data;
  return (
    <Page>
      <View className="gap-1 rounded-2xl bg-surface p-5">
        <Text className="font-jakarta-medium text-[13px] text-muted">{t('wallet.balance')}</Text>
        <Text className={`font-jakarta-extrabold text-[32px] ${w.balance < 0 ? 'text-red-600 dark:text-red-300' : 'text-ink'}`}>{peso(w.balance)}</Text>
        {w.is_locked && <Text className="font-jakarta text-[13px] text-red-600 dark:text-red-300">{t('wallet.locked')}</Text>}
        {(w.pending_top_ups ?? []).map((p) => (
          <Text key={p.id} className="font-jakarta text-[13px] text-amber-700 dark:text-amber-300">
            {peso(Number(p.amount))} · {t('wallet.pending')}
          </Text>
        ))}
      </View>

      {w.online_top_up?.available && <TopUpCard online={w.online_top_up} />}

      <Section title={t('wallet.history')} footer={t('wallet.footer')}>
        {w.transactions.length === 0 ? (
          <Empty icon="wallet-outline" title={t('wallet.empty.title')} body={t('wallet.empty.body')} />
        ) : (
          w.transactions.map((tx, i) => {
            const amount = Number(tx.amount);
            const adjustment = tx.type === 'ADJUSTMENT' || tx.source === 'ADMIN';
            const reason = adjustment ? (tx.description ?? '').replace(/^Adjustment:\s*/, '') : null;
            return (
              <View key={tx.id} className={`gap-1 px-4 py-3.5 ${i === w.transactions.length - 1 ? '' : 'border-b border-ink/10'}`}>
                <View className="flex-row items-center gap-3">
                  <Ionicons name={adjustment ? 'construct-outline' : amount >= 0 ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'} size={18} className={adjustment ? 'text-amber-600 dark:text-amber-300' : 'text-muted'} />
                  <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink" numberOfLines={1}>
                    {adjustment ? t('wallet.adjustment') : (TYPE_LABEL[tx.type] ? tl(TYPE_LABEL[tx.type]) : (tx.description ?? tx.type))}
                  </Text>
                  <Text className={`font-jakarta-bold text-[15px] ${amount >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600 dark:text-red-300'}`}>
                    {amount >= 0 ? '+' : '−'}
                    {peso(Math.abs(amount))}
                  </Text>
                </View>
                {adjustment && reason ? (
                  <Text className="ml-[30px] font-jakarta text-[13px] leading-5 text-ink-2">{t('wallet.reason', { reason })}</Text>
                ) : tx.description && !TYPE_LABEL[tx.type] ? null : tx.description ? (
                  <Text className="ml-[30px] font-jakarta text-[13px] text-muted" numberOfLines={2}>
                    {tx.description}
                  </Text>
                ) : null}
                <View className="ml-[30px] flex-row items-center gap-2">
                  <Text className="font-jakarta text-[12px] text-faint">{shortDate(tx.created_at)}</Text>
                  {adjustment && <Badge label="iPasada" tone="amber" />}
                </View>
              </View>
            );
          })
        )}
      </Section>
    </Page>
  );
}
