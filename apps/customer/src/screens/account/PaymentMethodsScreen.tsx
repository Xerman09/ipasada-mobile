import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, authErrorMessage, type Me, pitakaApi, type Preferences, Text, type WalletLink } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Linking } from 'react-native';

import { AccountPage, ConfirmSheet, type IconName, Row, Section, SoonNote } from '../../components/account/AccountUI';
import { msg, useTl } from '../../i18n';

type Method = Preferences['default_payment_method'];
type Wallet = WalletLink['method'];

const METHODS: { id: Method; title: string; subtitle: string; icon: IconName }[] = [
  { id: 'CASH', title: msg('Cash'), subtitle: msg('Pay your driver when you arrive'), icon: 'cash-outline' },
  { id: 'PITAKA', title: 'Pitaka', subtitle: msg('Your iPasada balance. The fare is set aside when you book'), icon: 'wallet-outline' },
  { id: 'GCASH', title: 'GCash', subtitle: msg('Pay in the app once a driver accepts'), icon: 'phone-portrait-outline' },
  { id: 'MAYA', title: 'Maya', subtitle: msg('Pay in the app once a driver accepts'), icon: 'card-outline' },
];
const WALLET_NAME: Record<Wallet, string> = { GCASH: 'GCash', MAYA: 'Maya' };

/**
 * The default way to pay (users.default_payment_method), picked first on the fare screen, and
 * (Phase 33.7) linked GCash / Maya accounts: a linked account pays GCash or Maya rides by itself
 * when a driver accepts, without opening the wallet app.
 */
export function PaymentMethodsScreen() {
  const tl = useTl();
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const current = me.data?.preferences?.default_payment_method ?? 'CASH';
  const pitaka = useQuery({ queryKey: ['pitaka'], queryFn: pitakaApi.get, staleTime: 60_000 });
  const methods = METHODS.filter((m) => m.id !== 'PITAKA' || pitaka.data?.enabled || current === 'PITAKA');
  const [error, setError] = useState(false);
  const [unlinking, setUnlinking] = useState<WalletLink | null>(null);

  // Refreshes while a link waits for the passenger to approve it in GCash or Maya.
  const links = useQuery({
    queryKey: ['wallet-links'],
    queryFn: accountApi.walletLinks,
    refetchInterval: (q) => (q.state.data?.links.some((l) => l.status === 'PENDING') ? 4000 : false),
  });

  const save = useMutation({
    mutationFn: (method: Method) => accountApi.updatePreferences({ default_payment_method: method }),
    onMutate: () => setError(false),
    onSuccess: (prefs) => {
      const before = queryClient.getQueryData<Me>(['me']);
      if (before) queryClient.setQueryData<Me>(['me'], { ...before, preferences: prefs });
    },
    onError: () => setError(true),
  });
  const link = useMutation({
    mutationFn: accountApi.linkWallet,
    onSuccess: ({ auth_url }) => {
      void queryClient.invalidateQueries({ queryKey: ['wallet-links'] });
      void Linking.openURL(auth_url);
    },
  });
  const unlink = useMutation({
    mutationFn: (l: WalletLink) => accountApi.unlinkWallet(l.id),
    onSuccess: () => {
      setUnlinking(null);
      void queryClient.invalidateQueries({ queryKey: ['wallet-links'] });
    },
  });
  const shown = save.isPending ? save.variables : current;
  const linkFor = (m: Wallet) => links.data?.links.find((l) => l.method === m);

  return (
    <AccountPage>
      <Section title={tl('Default for new rides')} footer={tl('You can still choose another way to pay on the fare screen for each ride.')}>
        {methods.map((m, i) => (
          <Row
            key={m.id}
            icon={m.icon}
            title={tl(m.title)}
            subtitle={tl(m.subtitle)}
            onPress={m.id === shown ? undefined : () => save.mutate(m.id)}
            right={m.id === shown ? <Ionicons name="checkmark-circle" size={22} className="text-primary" /> : null}
            last={i === methods.length - 1}
          />
        ))}
      </Section>

      {error && <Text className="px-1 font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{tl('Couldn’t save. Check your connection and try again.')}</Text>}

      {links.data?.available ? (
        <Section title={tl('Linked accounts')} footer={tl('A linked account pays your GCash or Maya rides by itself when a driver accepts. Unlink it any time.')}>
          {links.data.methods.map((m, i) => {
            const l = linkFor(m);
            const active = l?.status === 'ACTIVE';
            const pending = l?.status === 'PENDING';
            return (
              <Row
                key={m}
                icon={m === 'GCASH' ? 'phone-portrait-outline' : 'card-outline'}
                title={WALLET_NAME[m]}
                subtitle={active ? tl('Linked{account_hint}', { account_hint: l?.account_hint ? ` · ${l.account_hint}` : '' }) : pending ? tl('Waiting for you to approve it in the app') : tl('Not linked')}
                value={active ? tl('Unlink') : pending ? tl('Open again') : tl('Link')}
                onPress={active ? () => setUnlinking(l!) : () => link.mutate(m)}
                disabled={link.isPending}
                last={i === links.data.methods.length - 1}
              />
            );
          })}
        </Section>
      ) : (
        links.data && <SoonNote>{tl('Linking a GCash or Maya account is not available yet. You can still pay with them on each ride.')}</SoonNote>
      )}
      {(link.isError || unlink.isError) && (
        <Text className="px-1 font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{authErrorMessage(link.error ?? unlink.error)}</Text>
      )}

      <ConfirmSheet
        visible={!!unlinking}
        title={tl('Unlink {method}?', { method: unlinking ? WALLET_NAME[unlinking.method] : '' })}
        body={tl('Your rides won’t be paid from it anymore. You can still pay with it on each ride, or link it again.')}
        confirmLabel={tl('Unlink')}
        destructive
        busy={unlink.isPending}
        onConfirm={() => unlinking && unlink.mutate(unlinking)}
        onCancel={() => setUnlinking(null)}
      />
    </AccountPage>
  );
}
