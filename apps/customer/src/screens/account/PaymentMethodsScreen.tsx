import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, type Me, type Preferences } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Text } from '@itrike/shared';

import { AccountPage, type IconName, Row, Section, SoonNote } from '../../components/account/AccountUI';

type Method = Preferences['default_payment_method'];

const METHODS: { id: Method; title: string; subtitle: string; icon: IconName }[] = [
  { id: 'CASH', title: 'Cash', subtitle: 'Pay your driver when you arrive', icon: 'cash-outline' },
  { id: 'GCASH', title: 'GCash', subtitle: 'Prepay when you book', icon: 'phone-portrait-outline' },
  { id: 'MAYA', title: 'Maya', subtitle: 'Prepay when you book', icon: 'card-outline' },
];

/**
 * The default way to pay (users.default_payment_method), picked first on the fare screen.
 * It can still be changed for each ride. Linking a GCash or Maya account needs a payment gateway.
 */
export function PaymentMethodsScreen() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const current = me.data?.preferences?.default_payment_method ?? 'CASH';
  const [error, setError] = useState(false);

  const save = useMutation({
    mutationFn: (method: Method) => accountApi.updatePreferences({ default_payment_method: method }),
    onMutate: () => setError(false),
    onSuccess: (prefs) => {
      const before = queryClient.getQueryData<Me>(['me']);
      if (before) queryClient.setQueryData<Me>(['me'], { ...before, preferences: prefs });
    },
    onError: () => setError(true),
  });
  const shown = save.isPending ? save.variables : current;

  return (
    <AccountPage>
      <Section title="Default for new rides" footer="You can still choose another way to pay on the fare screen for each ride.">
        {METHODS.map((m, i) => (
          <Row
            key={m.id}
            icon={m.icon}
            title={m.title}
            subtitle={m.subtitle}
            onPress={m.id === shown ? undefined : () => save.mutate(m.id)}
            right={m.id === shown ? <Ionicons name="checkmark-circle" size={22} className="text-amber-700 dark:text-amber-300" /> : null}
            last={i === METHODS.length - 1}
          />
        ))}
      </Section>

      {error && <Text className="px-1 font-jakarta text-[13px] text-brand-crimson dark:text-red-400">Couldn’t save. Check your connection and try again.</Text>}

      <SoonNote>Linking your GCash or Maya account to iPasada is coming soon.</SoonNote>
    </AccountPage>
  );
}
