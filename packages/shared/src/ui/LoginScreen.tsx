import { type ReactNode, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { authErrorMessage, useAuthStore } from '../stores/authStore';

/** Accepts 09171234567, 9171234567, 639171234567 or +639171234567 and returns +639171234567. */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('63')) return `+${digits}`;
  if (digits.startsWith('0')) return `+63${digits.slice(1)}`;
  return `+63${digits}`;
}

interface Props {
  appName: string;
  tagline: string;
  /** "dark" for the rider app (navy), "light" for the passenger app. */
  tone: 'dark' | 'light';
  /** Extra actions under the Sign in button, e.g. "Use a code instead". */
  footer?: ReactNode;
}

export function LoginScreen({ appName, tagline, tone, footer }: Props) {
  const signIn = useAuthStore((s) => s.signIn);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dark = tone === 'dark';
  const phoneValid = /^\+639\d{9}$/.test(normalizePhone(phone));
  const canSubmit = phoneValid && password.length > 0 && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(normalizePhone(phone), password);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const label = `mb-2 text-sm font-medium ${dark ? 'text-slate-300' : 'text-slate-700'}`;
  const field = `rounded-xl border px-4 py-3 text-base ${dark ? 'border-white/15 bg-brand-navy text-white' : 'border-slate-300 bg-white text-brand-navy'}`;
  const placeholder = dark ? '#64748B' : '#94A3B8';

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className={`flex-1 ${dark ? 'bg-brand-slate' : 'bg-brand-canvas'}`}>
      <ScrollView contentContainerClassName="flex-grow justify-center p-6" keyboardShouldPersistTaps="handled">
        <View className="mb-8">
          <View className="mb-4 size-14 items-center justify-center rounded-2xl bg-brand-amber">
            <Text className="text-2xl font-bold text-brand-navy">iT</Text>
          </View>
          <Text className={`text-3xl font-semibold ${dark ? 'text-white' : 'text-brand-navy'}`}>{appName}</Text>
          <Text className={`mt-1 text-base ${dark ? 'text-slate-300' : 'text-slate-600'}`}>{tagline}</Text>
        </View>

        <View className="gap-4">
          <View>
            <Text className={label} nativeID="phone-label">
              Mobile number
            </Text>
            <TextInput
              accessibilityLabelledBy="phone-label"
              value={phone}
              onChangeText={setPhone}
              placeholder="0917 123 4567"
              placeholderTextColor={placeholder}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              returnKeyType="next"
              className={field}
            />
          </View>

          <View>
            <Text className={label} nativeID="password-label">
              Password
            </Text>
            <View className="justify-center">
              <TextInput
                accessibilityLabelledBy="password-label"
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                placeholderTextColor={placeholder}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={submit}
                className={`${field} pr-20`}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                hitSlop={8}
                className="absolute right-3 px-2 py-1"
              >
                <Text className="text-sm font-semibold text-brand-amber">{showPassword ? 'Hide' : 'Show'}</Text>
              </Pressable>
            </View>
          </View>

          {error && (
            <View accessibilityRole="alert" className="rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3">
              <Text className={`text-sm ${dark ? 'text-red-200' : 'text-brand-crimson'}`}>{error}</Text>
            </View>
          )}

          <Pressable
            onPress={submit}
            disabled={!canSubmit}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSubmit, busy }}
            className={`mt-2 flex-row items-center justify-center gap-2 rounded-xl px-4 py-4 active:scale-[0.98] ${canSubmit ? 'bg-brand-amber' : 'bg-brand-amber/40'}`}
          >
            {busy && <ActivityIndicator color="#0F1E36" />}
            <Text className="text-base font-semibold text-brand-navy">{busy ? 'Signing in' : 'Sign in'}</Text>
          </Pressable>
          {footer}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
