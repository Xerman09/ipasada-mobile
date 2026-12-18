import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, authErrorMessage, ErrorBox, Field, Text, useAuthStore } from '@itrike/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { ConfirmSheet, Page, Pill, Section } from '../../components/account/RiderUI';
import { msg, useTl } from '../../i18n';

/** What DELETE /me does for a driver (AccountErasureService). Keep in step with the backend. */
const WHAT_HAPPENS = [
  msg('You’re signed out on every phone.'),
  msg('Your name, birthday, email and emergency contacts are erased, and your tricycle and its care notes are removed.'),
  msg('Your TODA membership ends, so your body number is free for another driver.'),
  msg('Your mobile number is freed, so you can sign up again later.'),
  msg('Your license, papers, selfies, trips, earnings and commissions are kept without your details, for safety reports and as the law requires.'),
];

/**
 * Phase 41: a driver deletes their own account (both app stores require it). DELETE /me with the
 * password, behind a final confirmation, then signs out on this phone. The server refuses while
 * the driver is working or their wallet is not at ₱0, and says what to do first.
 */
export function DeleteAccountScreen() {
  const tl = useTl();
  const clearSession = useAuthStore((s) => s.clearSession);
  const [password, setPassword] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: () => accountApi.deleteAccount(password),
    onSuccess: () => clearSession(),
    onError: (e) => {
      setConfirming(false);
      setError(authErrorMessage(e));
    },
  });

  return (
    <Page>
      <View className="items-center pt-4">
        <View className="items-center justify-center rounded-full bg-red-100 dark:bg-red-400/15" style={{ width: 64, height: 64 }}>
          <Ionicons name="trash-outline" size={28} className="text-brand-crimson dark:text-red-400" />
        </View>
        <Text className="mt-4 text-center font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-ink">{tl('Delete your iPasada Rider account')}</Text>
        <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-muted">{tl('This can’t be undone.')}</Text>
      </View>

      <Section title={tl('What happens')}>
        <View className="gap-3 p-4">
          {WHAT_HAPPENS.map((line) => (
            <View key={line} className="flex-row gap-2.5">
              <View className="rounded-full bg-faint" style={{ width: 6, height: 6, marginTop: 8 }} />
              <Text className="flex-1 font-jakarta text-[15px] leading-[22px] text-ink">{tl(line)}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section
        title={tl('Confirm it’s you')}
        footer={tl('First finish your trip, leave the terminal queue and release any scheduled rides. Your wallet must be at ₱0: settle it with your TODA or iPasada support.')}
      >
        <View className="p-4">
          <Field label={tl('Password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" />
        </View>
      </Section>

      <ErrorBox message={error} />
      <Pill label={tl('Delete my account')} variant="danger" onPress={() => (setError(null), setConfirming(true))} disabled={!password} />

      <ConfirmSheet
        visible={confirming}
        title={tl('Delete your account?')}
        body={tl('Your account and personal details will be erased. You can’t undo this.')}
        confirmLabel={tl('Delete account')}
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirming(false)}
      />
    </Page>
  );
}
