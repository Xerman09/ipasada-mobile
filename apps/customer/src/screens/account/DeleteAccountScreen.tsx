import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, authErrorMessage, ErrorBox, Field, useAuthStore , Text } from '@itrike/shared';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { View } from 'react-native';

import { AccountPage, ConfirmSheet, PillButton, Section } from '../../components/account/AccountUI';
import { msg, useTl } from '../../i18n';

/** What DELETE /me does (PassengerAccountController::destroy). Keep in step with the backend. */
const WHAT_HAPPENS = [
  msg('You’re signed out on every phone.'),
  msg('Your name, birthday, email, home address, saved places and emergency contacts are erased.'),
  msg('Your mobile number is freed, so you can sign up again later.'),
  msg('Ride, payment, SOS and ID-check records are kept without your details, for safety reports and as the law requires.'),
];

/** DELETE /me with the password, behind a final confirmation; then signs out on this phone. */
export function DeleteAccountScreen() {
  const tl = useTl();
  const clearSession = useAuthStore((s) => s.clearSession);
  const [password, setPassword] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Phase 45: money left in Pitaka is lost with the account, so that needs a yes of its own.
  const [losing, setLosing] = useState<number | null>(null);

  const remove = useMutation({
    mutationFn: (forfeitPitaka: boolean) => accountApi.deleteAccount(password, forfeitPitaka),
    onSuccess: () => clearSession(),
    onError: (e) => {
      setConfirming(false);
      const data = isAxiosError(e) ? (e.response?.data as { reason?: string; pitaka_balance?: number } | undefined) : undefined;
      if (data?.reason === 'PITAKA_BALANCE') return setLosing(data.pitaka_balance ?? 0);
      setLosing(null);
      setError(authErrorMessage(e));
    },
  });

  return (
    <AccountPage>
      <View className="items-center pt-4">
        <View className="items-center justify-center rounded-full bg-red-100 dark:bg-red-400/15" style={{ width: 64, height: 64 }}>
          <Ionicons name="trash-outline" size={28} className="text-brand-crimson dark:text-red-400" />
        </View>
        <Text className="mt-4 text-center font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-ink">{tl('Delete your iPasada account')}</Text>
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

      <Section title={tl('Confirm it’s you')} footer={tl('Finish or cancel any current ride first. Accounts with an unpaid penalty are closed through iPasada support.')}>
        <View className="p-4">
          <Field label={tl('Password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" />
        </View>
      </Section>

      <ErrorBox message={error} />
      <PillButton label={tl('Delete my account')} variant="danger" onPress={() => (setError(null), setConfirming(true))} disabled={!password} />

      <ConfirmSheet
        visible={confirming}
        title={tl('Delete your account?')}
        body={tl('Your account and personal details will be erased. You can’t undo this.')}
        confirmLabel={tl('Delete account')}
        destructive
        busy={remove.isPending}
        onConfirm={() => remove.mutate(false)}
        onCancel={() => setConfirming(false)}
      />
      <ConfirmSheet
        visible={losing !== null}
        title={tl('You will lose ₱{amount}', { amount: (losing ?? 0).toFixed(2) })}
        body={tl('This is still in your Pitaka. It can’t be cashed out, so it is lost when your account is deleted. You can spend it on rides first.')}
        confirmLabel={tl('Lose it and delete my account')}
        cancelLabel={tl('Keep my account')}
        destructive
        busy={remove.isPending}
        onConfirm={() => remove.mutate(true)}
        onCancel={() => setLosing(null)}
      />
    </AccountPage>
  );
}
