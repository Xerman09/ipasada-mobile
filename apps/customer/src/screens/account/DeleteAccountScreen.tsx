import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, authErrorMessage, ErrorBox, Field, useAuthStore , Text } from '@itrike/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { AccountPage, ConfirmSheet, PillButton, Section } from '../../components/account/AccountUI';

/** What DELETE /me does (PassengerAccountController::destroy). Keep in step with the backend. */
const WHAT_HAPPENS = [
  'You’re signed out on every phone.',
  'Your name, birthday, email, home address, saved places and emergency contacts are erased.',
  'Your mobile number is freed, so you can sign up again later.',
  'Ride, payment, SOS and ID-check records are kept without your details, for safety reports and as the law requires.',
];

/** DELETE /me with the password, behind a final confirmation; then signs out on this phone. */
export function DeleteAccountScreen() {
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
    <AccountPage>
      <View className="items-center pt-4">
        <View className="items-center justify-center rounded-full" style={{ width: 64, height: 64, backgroundColor: '#FEE2E2' }}>
          <Ionicons name="trash-outline" size={28} color="#DC2626" />
        </View>
        <Text className="mt-4 text-center font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-brand-navy">Delete your iPasada account</Text>
        <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-slate-500">This can’t be undone.</Text>
      </View>

      <Section title="What happens">
        <View className="gap-3 p-4">
          {WHAT_HAPPENS.map((line) => (
            <View key={line} className="flex-row gap-2.5">
              <View className="rounded-full" style={{ width: 6, height: 6, marginTop: 8, backgroundColor: '#94A3B8' }} />
              <Text className="flex-1 font-jakarta text-[15px] leading-[22px] text-brand-navy">{line}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Confirm it’s you" footer="Finish or cancel any current ride first. Accounts with an unpaid penalty are closed through iPasada support.">
        <View className="p-4">
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" />
        </View>
      </Section>

      <ErrorBox message={error} />
      <PillButton label="Delete my account" variant="danger" onPress={() => (setError(null), setConfirming(true))} disabled={!password} />

      <ConfirmSheet
        visible={confirming}
        title="Delete your account?"
        body="Your account and personal details will be erased. You can’t undo this."
        confirmLabel="Delete account"
        destructive
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirming(false)}
      />
    </AccountPage>
  );
}
