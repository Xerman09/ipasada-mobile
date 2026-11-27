import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { getConfig } from '../config';
import { authErrorMessage, useAuthStore } from '../stores/authStore';
import { AuthScaffold, ErrorBox, Field, PrimaryButton, TextLink } from './AuthScaffold';
import { useSignupStore } from './signupStore';

/** True for a real calendar date written YYYY-MM-DD that is after today. */
export function isFutureDate(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  // Rejects dates like 2028-02-30 that JavaScript would roll over into March.
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date > today;
}

/** Last sign-up step: name and optional password, plus the driver's license for the rider app. */
export function DetailsScreen() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);
  const { phone, code, privacyAccepted, termsAccepted, set, reset } = useSignupStore();
  const driver = getConfig().allowedRole === 'DRIVER';

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [license, setLicense] = useState('');
  const [expiry, setExpiry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountExists, setAccountExists] = useState(false);

  const passwordOk = password === '' || password.length >= 8;
  const licenseOk = !driver || (/^[A-Za-z0-9-]{5,50}$/.test(license.trim()) && isFutureDate(expiry));
  const canSubmit = name.trim().length >= 2 && passwordOk && licenseOk && privacyAccepted && termsAccepted;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await register({
        phone_number: phone,
        otp: code,
        full_name: name.trim(),
        password: password || undefined,
        ...(driver ? { license_number: license.trim().toUpperCase(), license_expiration_date: expiry } : {}),
      });
      reset(); // signed in: the app switches to the signed-in screens
    } catch (e) {
      const errors = isAxiosError(e) ? (e.response?.data as { errors?: Record<string, string[]> })?.errors : undefined;
      if (errors?.otp) {
        // Wrong or expired code: back to the code screen to get a new one.
        set({ codeError: errors.otp[0] });
        router.dismissTo('/otp');
        return;
      }
      // Number already registered (e.g. an earlier attempt went through but timed out): offer sign-in.
      setAccountExists(!!errors?.phone_number);
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScaffold
      title={driver ? 'Driver details' : 'About you'}
      subtitle={driver ? 'Use the name and license exactly as printed on your LTO driver’s license.' : 'This is how your driver will greet you.'}
    >
      <Field label="Full name" value={name} onChangeText={setName} placeholder="Juan Dela Cruz" autoComplete="name" textContentType="name" />

      {driver && (
        <>
          <Field
            label="Driver’s license number"
            value={license}
            onChangeText={(v) => setLicense(v.toUpperCase())}
            placeholder="N01-23-456789"
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Field
            label="License expiry date"
            value={expiry}
            onChangeText={setExpiry}
            placeholder="YYYY-MM-DD"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            hint={expiry.length === 10 && !isFutureDate(expiry) ? 'Enter a valid date after today, for example 2028-06-30.' : 'As printed on your license, for example 2028-06-30.'}
          />
        </>
      )}

      <Field
        label="Password (optional)"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        hint={!passwordOk ? 'Use at least 8 characters, or leave it empty to sign in with a code each time.' : 'Leave empty to always sign in with a texted code.'}
      />

      <ErrorBox message={error} />
      {accountExists ? (
        <TextLink
          label="Go to sign in"
          onPress={() => {
            reset();
            router.dismissTo('/sign-in');
          }}
        />
      ) : (
        <PrimaryButton label="Create account" busyLabel="Creating account" onPress={submit} disabled={!canSubmit} busy={busy} />
      )}
    </AuthScaffold>
  );
}
