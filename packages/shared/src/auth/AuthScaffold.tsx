import type { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, type TextInputProps, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getConfig } from '../config';

/** The rider app is navy; the passenger app is light. */
export function useAuthTone() {
  const dark = getConfig().app === 'rider';

  return {
    dark,
    screen: dark ? 'bg-brand-navy' : 'bg-brand-canvas',
    title: dark ? 'text-white' : 'text-brand-navy',
    body: dark ? 'text-slate-300' : 'text-slate-600',
    label: dark ? 'text-slate-200' : 'text-brand-navy',
    field: `rounded-xl border px-4 py-3.5 text-base ${dark ? 'border-white/15 bg-brand-slate text-white' : 'border-slate-300 bg-white text-brand-navy'}`,
    link: 'text-brand-amber',
    placeholder: dark ? '#94A3B8' : '#94A3B8',
  };
}

export function AuthScaffold({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const t = useAuthTone();

  return (
    <SafeAreaView className={`flex-1 ${t.screen}`} edges={['bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="grow gap-5 px-6 py-6" keyboardShouldPersistTaps="handled">
          <View>
            <Text className={`text-2xl font-semibold ${t.title}`}>{title}</Text>
            {subtitle && <Text className={`mt-1 text-base ${t.body}`}>{subtitle}</Text>}
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Field({ label, hint, ...input }: TextInputProps & { label: string; hint?: string }) {
  const t = useAuthTone();

  return (
    <View className="gap-1.5">
      <Text className={`text-sm font-medium ${t.label}`}>{label}</Text>
      <TextInput placeholderTextColor={t.placeholder} accessibilityLabel={label} className={t.field} {...input} />
      {hint && <Text className={`text-xs ${t.body}`}>{hint}</Text>}
    </View>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  const t = useAuthTone();
  if (!message) return null;

  return (
    <View accessibilityRole="alert" className="rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3">
      <Text className={`text-sm ${t.dark ? 'text-red-200' : 'text-brand-crimson'}`}>{message}</Text>
    </View>
  );
}

export function PrimaryButton({ label, busyLabel, onPress, disabled, busy }: { label: string; busyLabel?: string; onPress: () => void; disabled?: boolean; busy?: boolean }) {
  const off = disabled || busy;

  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      className={`flex-row items-center justify-center gap-2 rounded-xl px-4 py-4 active:scale-[0.98] ${off ? 'bg-brand-amber/40' : 'bg-brand-amber'}`}
    >
      {busy && <ActivityIndicator color="#0F1E36" />}
      <Text className="text-base font-semibold text-brand-navy">{busy ? (busyLabel ?? label) : label}</Text>
    </Pressable>
  );
}

export function TextLink({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const t = useAuthTone();

  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="link" hitSlop={8} className="self-center py-1">
      <Text className={`text-sm font-semibold ${disabled ? t.body : t.link}`}>{label}</Text>
    </Pressable>
  );
}
