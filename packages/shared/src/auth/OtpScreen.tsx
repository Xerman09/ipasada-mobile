import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Text } from '../ui/Text';

import { authErrorMessage, sendOtp, useAuthStore } from '../stores/authStore';
import { normalizePhone } from '../ui/LoginScreen';
import { AuthScaffold, ErrorBox, Field, PrimaryButton, TextLink, useAuthTone } from './AuthScaffold';
import { useSignupStore } from './signupStore';

const RESEND_SECONDS = 60;

/**
 * Phone number (+63) and 6-digit code, with a resend countdown. Used to create an account
 * and to sign in without a password, depending on the mode set before opening it.
 */
export function OtpScreen() {
  const router = useRouter();
  const t = useAuthTone();
  const { mode, phone, codeError, set } = useSignupStore();
  const signInWithCode = useAuthStore((s) => s.signInWithCode);

  const [number, setNumber] = useState(phone ? phone.replace('+63', '0') : '');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>(phone ? 'code' : 'phone');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [testCode, setTestCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(codeError);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const e164 = normalizePhone(number);
  const phoneValid = /^\+639\d{9}$/.test(e164);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await sendOtp(e164);
      set({ phone: e164, codeError: null });
      setTestCode(result.mock_code ?? null);
      setStep('code');
      setCode('');
      setSecondsLeft(RESEND_SECONDS);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setError(null);
    if (mode === 'signup') {
      // The server checks the code when the account is created, after consent and details.
      set({ code, codeError: null });
      router.push('/consent');
      return;
    }
    setBusy(true);
    try {
      await signInWithCode(e164, code);
      useSignupStore.getState().reset();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (step === 'phone') {
    return (
      <AuthScaffold
        title={mode === 'signup' ? 'Create your account' : 'Sign in with a code'}
        subtitle="We will text a 6-digit code to your mobile number."
      >
        <Field
          label="Mobile number"
          value={number}
          onChangeText={setNumber}
          placeholder="0917 123 4567"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          returnKeyType="next"
          onSubmitEditing={() => phoneValid && send()}
          hint={number && !phoneValid ? 'Use a Philippine mobile number, for example 0917 123 4567.' : undefined}
        />
        <ErrorBox message={error} />
        <PrimaryButton label="Send code" busyLabel="Sending" onPress={send} disabled={!phoneValid} busy={busy} />
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold title="Enter the code" subtitle={`We sent a 6-digit code to ${phone || e164}. It works for 5 minutes.`}>
      <Field
        label="6-digit code"
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        placeholder="123456"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        returnKeyType="go"
        onSubmitEditing={() => code.length === 6 && verify()}
      />
      {testCode && (
        <View className="rounded-xl border border-brand-sky/40 bg-brand-sky/10 p-3">
          <Text className={`text-sm ${t.body}`}>Local test server: the code is {testCode}. Real phones get it by SMS.</Text>
        </View>
      )}
      <ErrorBox message={error} />
      <PrimaryButton label={mode === 'signup' ? 'Continue' : 'Sign in'} busyLabel="Signing in" onPress={verify} disabled={code.length !== 6} busy={busy} />
      <TextLink
        label={secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
        onPress={send}
        disabled={secondsLeft > 0 || busy}
      />
      <TextLink
        label="Use a different number"
        onPress={() => {
          set({ phone: '', codeError: null });
          setStep('phone');
          setError(null);
        }}
      />
    </AuthScaffold>
  );
}
