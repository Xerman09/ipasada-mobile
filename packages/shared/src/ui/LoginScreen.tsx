import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentRef, type ReactNode, type Ref, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, type TextInputProps, View } from 'react-native';
import { Text } from './Text';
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
  // Second step on a new phone: the server texted a code (null until it asks).
  const [codeStep, setCodeStep] = useState<{ message: string; mockCode?: string } | null>(null);
  const [code, setCode] = useState('');
  const passwordRef = useRef<TextInputHandle>(null);

  const dark = tone === 'dark';
  const phoneValid = /^\+639\d{9}$/.test(normalizePhone(phone));
  const codeValid = /^\d{6}$/.test(code);
  const canSubmit = phoneValid && password.length > 0 && (!codeStep || codeValid) && !busy;
  const muted = dark ? '#94A3B8' : '#64748B';

  // Changing the number or password starts over.
  const editPhone = (v: string) => {
    setPhone(v);
    setCodeStep(null);
    setCode('');
  };
  const editPassword = (v: string) => {
    setPassword(v);
    setCodeStep(null);
    setCode('');
  };

  const run = async (deviceCode?: string) => {
    setBusy(true);
    setError(null);
    try {
      const result = await signIn(normalizePhone(phone), password, deviceCode);
      if (result.status === 'code-required') {
        setCodeStep({ message: result.message, mockCode: result.mockCode });
        setCode('');
      }
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (canSubmit) void run(codeStep ? code : undefined);
  };

  return (
    <SafeAreaView className={`flex-1 ${dark ? 'bg-brand-navy' : 'bg-surface'}`}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView contentContainerClassName="grow px-6 pb-6 pt-10" keyboardShouldPersistTaps="handled">
          <View className="w-full max-w-[420px] flex-1 self-center">
            <View className="flex-row items-center justify-center gap-2">
              <View className="size-9 items-center justify-center rounded-[11px] bg-brand-amber">
                <Text className="font-jakarta-extrabold text-[17px] tracking-[-0.5px] text-brand-navy">iP</Text>
              </View>
              <Text className={`font-jakarta-extrabold text-[19px] tracking-[-0.4px] ${dark ? 'text-white' : 'text-brand-navy'}`}>iPasada</Text>
              {badge && <Text className="font-jakarta-semibold text-[19px] tracking-[-0.2px] text-brand-amber">{badge}</Text>}
            </View>

            <Text className={`mt-14 text-center font-jakarta-extrabold text-[34px] leading-[40px] tracking-[-1px] ${dark ? 'text-white' : 'text-ink'}`}>
              {title}
            </Text>
            <Text className="mt-2.5 text-center font-jakarta text-[16px] leading-[24px]" style={{ color: muted }}>
              {subtitle}
            </Text>

            <View className="mt-10 gap-4">
              <Field
                dark={dark}
                id="phone"
                label="Mobile number"
                prefix="+63"
                value={phone}
                onChangeText={editPhone}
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
                onChangeText={editPassword}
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

              {codeStep && (
                <View className="gap-3">
                  <View className="flex-row gap-2.5">
                    <Ionicons name="shield-checkmark-outline" size={18} color={dark ? '#F59E0B' : '#B45309'} />
                    <Text className={`flex-1 font-jakarta text-[14px] leading-5 ${dark ? 'text-slate-300' : 'text-ink-3'}`}>{codeStep.message}</Text>
                  </View>
                  <Field
                    dark={dark}
                    id="device-code"
                    label="6-digit code"
                    value={code}
                    onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
                    placeholder="6-digit code"
                    keyboardType="number-pad"
                    autoComplete="one-time-code"
                    textContentType="oneTimeCode"
                    maxLength={6}
                    autoFocus
                    returnKeyType="go"
                    onSubmitEditing={submit}
                  />
                  {codeStep.mockCode && (
                    <Text className={`font-jakarta text-[13px] ${dark ? 'text-sky-300' : 'text-brand-sky dark:text-sky-400'}`}>
                      Local test server: the code is {codeStep.mockCode}. Real phones get it by SMS.
                    </Text>
                  )}
                  <Pressable onPress={() => void run()} disabled={busy} accessibilityRole="button" hitSlop={8} className="self-start">
                    <Text className={`font-jakarta-semibold text-[14px] ${dark ? 'text-white' : 'text-ink'}`}>Send a new code</Text>
                  </Pressable>
                </View>
              )}

              {error && (
                <Text accessibilityRole="alert" className={`font-jakarta-medium text-[14px] leading-5 ${dark ? 'text-red-300' : 'text-brand-crimson dark:text-red-400'}`}>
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
                canSubmit || busy ? 'bg-brand-amber' : dark ? 'bg-white/10' : 'bg-surface-3'
              }`}
            >
              {busy && <ActivityIndicator color={NAVY} />}
              <Text
                className={`font-jakarta-bold text-[16px] tracking-[0.1px] ${canSubmit || busy ? 'text-brand-navy' : dark ? 'text-slate-500' : 'text-faint'}`}
              >
                {busy ? 'Signing in' : codeStep ? 'Verify and sign in' : 'Sign in'}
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
      className={`h-14 flex-row items-center rounded-2xl border px-4 ${dark ? 'bg-white/[0.06]' : 'bg-surface-3'} ${
        focused ? 'border-brand-amber' : 'border-transparent'
      }`}
    >
      {prefix && <Text className={`mr-3 font-jakarta-semibold text-[17px] ${dark ? 'text-white' : 'text-ink'}`}>{prefix}</Text>}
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
        className={`h-full flex-1 font-jakarta-medium text-[17px] ${dark ? 'text-white' : 'text-ink'}`}
        style={Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined}
        {...input}
      />
      {trailing}
    </View>
  );
}
