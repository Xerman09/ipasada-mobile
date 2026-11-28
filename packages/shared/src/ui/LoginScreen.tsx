import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentRef, type ReactNode, type Ref, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, type TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authErrorMessage, useAuthStore } from '../stores/authStore';

/** Accepts 09171234567, 9171234567, 639171234567 or +639171234567 and returns +639171234567. */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('63')) return `+${digits}`;
  if (digits.startsWith('0')) return `+63${digits.slice(1)}`;
  return `+63${digits}`;
}

type TextInputHandle = ComponentRef<typeof TextInput>;

interface Props {
  /** Small label next to the logo, e.g. "Rider". */
  badge?: string;
  title: string;
  subtitle: string;
  /** "dark" for the rider app (flat navy), "light" for the passenger app (white). */
  tone: 'dark' | 'light';
  /** Quiet actions under the Sign in button, e.g. "Use a code instead". */
  footer?: ReactNode;
}

const AMBER = '#F59E0B';
const NAVY = '#0F1E36';

/** Minimal sign-in: logo, title, two fields, and the button at the bottom. Shared by both apps. */
export function LoginScreen({ badge, title, subtitle, tone, footer }: Props) {
  const signIn = useAuthStore((s) => s.signIn);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputHandle>(null);

  const dark = tone === 'dark';
  const phoneValid = /^\+639\d{9}$/.test(normalizePhone(phone));
  const canSubmit = phoneValid && password.length > 0 && !busy;
  const muted = dark ? '#94A3B8' : '#64748B';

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

  return (
    <SafeAreaView className={`flex-1 ${dark ? 'bg-brand-navy' : 'bg-white'}`}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView contentContainerClassName="grow px-6 pb-6 pt-10" keyboardShouldPersistTaps="handled">
          <View className="w-full max-w-[420px] flex-1 self-center">
            <View className="flex-row items-center gap-2">
              <View className="size-9 items-center justify-center rounded-xl bg-brand-amber">
                <Text className="text-base font-extrabold text-brand-navy">iT</Text>
              </View>
              <Text className={`text-lg font-bold ${dark ? 'text-white' : 'text-brand-navy'}`}>iTrike</Text>
              {badge && <Text className="text-lg font-medium text-brand-amber">{badge}</Text>}
            </View>

            <Text className={`mt-12 text-[28px] font-bold leading-9 ${dark ? 'text-white' : 'text-brand-navy'}`}>{title}</Text>
            <Text className="mt-2 text-base leading-6" style={{ color: muted }}>
              {subtitle}
            </Text>

            <View className="mt-10 gap-4">
              <Field
                dark={dark}
                id="phone"
                label="Mobile number"
                prefix="+63"
                value={phone}
                onChangeText={setPhone}
                placeholder="917 123 4567"
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                returnKeyType="next"
                maxLength={16}
                onSubmitEditing={() => passwordRef.current?.focus()}
                trailing={phoneValid ? <Ionicons name="checkmark-circle" size={20} color="#10B981" accessibilityLabel="Number looks right" /> : undefined}
              />
              <Field
                dark={dark}
                id="password"
                ref={passwordRef}
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={submit}
                trailing={
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    hitSlop={10}
                  >
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={muted} />
                  </Pressable>
                }
              />

              {error && (
                <Text accessibilityRole="alert" className={`text-sm leading-5 ${dark ? 'text-red-300' : 'text-brand-crimson'}`}>
                  {error}
                </Text>
              )}
            </View>

            <View className="min-h-10 flex-1" />

            <Pressable
              onPress={submit}
              disabled={!canSubmit}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              accessibilityState={{ disabled: !canSubmit, busy }}
              className={`h-14 flex-row items-center justify-center gap-2 rounded-full active:opacity-80 ${
                canSubmit || busy ? 'bg-brand-amber' : dark ? 'bg-white/10' : 'bg-slate-100'
              }`}
            >
              {busy && <ActivityIndicator color={NAVY} />}
              <Text className={`text-base font-semibold ${canSubmit || busy ? 'text-brand-navy' : dark ? 'text-slate-500' : 'text-slate-400'}`}>
                {busy ? 'Signing in' : 'Sign in'}
              </Text>
            </Pressable>

            {footer && <View className="mt-5">{footer}</View>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type FieldProps = TextInputProps & {
  dark: boolean;
  id: string;
  label: string;
  prefix?: string;
  trailing?: ReactNode;
  ref?: Ref<TextInputHandle>;
};

/** A soft filled field; the outline turns amber while typing. */
function Field({ dark, id, label, prefix, trailing, ref, onFocus, onBlur, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View
      className={`h-14 flex-row items-center rounded-2xl border px-4 ${dark ? 'bg-white/[0.06]' : 'bg-slate-100'} ${
        focused ? 'border-brand-amber' : 'border-transparent'
      }`}
    >
      {prefix && <Text className={`mr-3 text-base font-semibold ${dark ? 'text-white' : 'text-brand-navy'}`}>{prefix}</Text>}
      <TextInput
        ref={ref}
        nativeID={id}
        accessibilityLabel={label}
        placeholderTextColor={dark ? '#64748B' : '#94A3B8'}
        selectionColor={AMBER}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={`h-full flex-1 text-base ${dark ? 'text-white' : 'text-brand-navy'}`}
        style={Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined}
        {...input}
      />
      {trailing}
    </View>
  );
}
