import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, type TextInputProps, View } from 'react-native';
import { useAccent } from '../theme/accent';
import { useTheme } from '../theme/themeStore';
import { Text } from '../ui/Text';
import { type SharedKey, useSharedT } from '../i18n';
import { SafeAreaView } from 'react-native-safe-area-context';


/** Sign-up screen classes. Role colors, so both apps follow light and dark mode. */
export function useAuthTone() {
  const a = useAccent();
  return {
    /** Accent colors: emerald and gold in the passenger app, amber in the rider app. */
    a,
    screen: 'bg-canvas',
    title: 'text-ink',
    body: 'text-ink-3',
    label: 'text-ink',
    field: `rounded-xl border px-4 py-3.5 font-jakarta-medium text-base border-line-strong bg-surface text-ink`,
    link: a.link,
    placeholder: '#94A3B8',
  };
}

export function AuthScaffold({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const t = useAuthTone();

  return (
    <SafeAreaView className={`flex-1 ${t.screen}`} edges={['bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="grow gap-5 px-6 py-6" keyboardShouldPersistTaps="handled">
          <View>
            <Text className={`font-jakarta-extrabold text-[26px] tracking-[-0.6px] ${t.title}`}>{title}</Text>
            {subtitle && <Text className={`mt-1.5 font-jakarta text-base leading-6 ${t.body}`}>{subtitle}</Text>}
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
      <Text className={`font-jakarta-semibold text-sm ${t.label}`}>{label}</Text>
      <TextInput placeholderTextColor={t.placeholder} accessibilityLabel={label} className={t.field} {...input} />
      {hint && <Text className={`font-jakarta text-xs leading-4 ${t.body}`}>{hint}</Text>}
    </View>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  const t = useAuthTone();
  if (!message) return null;

  return (
    <View accessibilityRole="alert" className="rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3">
      <Text className={`font-jakarta-medium text-sm text-brand-crimson dark:text-red-400`}>{message}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  busyLabel,
  onPress,
  disabled,
  busy,
  tone,
}: {
  label: string;
  busyLabel?: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  /** Defaults to the app's look: emerald in the passenger app, amber in the rider app. */
  tone?: 'amber' | 'emerald';
}) {
  const off = disabled || busy;
  const { colors } = useTheme();
  const accent = useAccent();
  const emerald = tone ? tone === 'emerald' : accent.passenger;
  const bg = emerald ? (off ? 'bg-primary/40' : 'bg-primary') : off ? 'bg-brand-amber/40' : 'bg-brand-amber';

  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      className={`flex-row items-center justify-center gap-2 rounded-xl px-4 py-4 active:scale-[0.98] ${bg}`}
    >
      {busy && <ActivityIndicator color={emerald ? colors['on-primary'] : '#0F1E36'} />}
      <Text className={`font-jakarta-bold text-base ${emerald ? 'text-on-primary' : 'text-brand-navy'}`}>{busy ? (busyLabel ?? label) : label}</Text>
    </Pressable>
  );
}

export function TextLink({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const t = useAuthTone();

  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="link" hitSlop={8} className="self-center py-1">
      <Text className={`font-jakarta-semibold text-sm ${disabled ? t.body : t.link}`}>{label}</Text>
    </Pressable>
  );
}

/** A small heading that groups fields, e.g. "Home address". */
export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const t = useAuthTone();

  return (
    <View className="gap-3.5">
      <View className="gap-0.5 pt-2">
        <Text className={`font-jakarta-bold text-[13px] uppercase tracking-[1px] ${t.a.heading}`}>{title}</Text>
        {hint && <Text className={`font-jakarta text-[13px] ${t.body}`}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

/** One choice out of a few, as side-by-side buttons. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  const t = useAuthTone();

  return (
    <View className="gap-1.5">
      <Text className={`font-jakarta-semibold text-sm ${t.label}`}>{label}</Text>
      <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              className={`h-12 flex-1 items-center justify-center rounded-xl border ${
                on ? t.a.picked : 'border-line-strong bg-surface'
              }`}
            >
              <Text className={`font-jakarta-semibold text-[15px] ${on ? t.a.pickedText : t.title}`}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The same rules the server enforces for a new password. */
export const PASSWORD_RULES: { key: SharedKey; test: (p: string) => boolean }[] = [
  { key: 'pw.len', test: (p) => p.length >= 8 },
  { key: 'pw.upper', test: (p) => /[A-Z]/.test(p) },
  { key: 'pw.lower', test: (p) => /[a-z]/.test(p) },
  { key: 'pw.number', test: (p) => /\d/.test(p) },
  { key: 'pw.symbol', test: (p) => /[^A-Za-z0-9\s]/.test(p) },
];

export const isStrongPassword = (p: string) => PASSWORD_RULES.every((r) => r.test(p));

/** A four-step strength bar and the checklist, updating as the person types. */
export function PasswordStrength({ password }: { password: string }) {
  const t = useAuthTone();
  const tr = useSharedT();
  const met = PASSWORD_RULES.filter((r) => r.test(password)).length;
  const level = password === '' ? 0 : met <= 2 ? 1 : met <= 3 ? 2 : met === 4 ? 3 : 4;
  const [name, color] = [
    ['', 'bg-line-strong'],
    [tr('pw.weak'), 'bg-brand-crimson'],
    [tr('pw.fair'), 'bg-amber-500'],
    [tr('pw.good'), 'bg-sky-500'],
    [tr('pw.strong'), 'bg-brand-emerald'],
  ][level];

  return (
    <View className="gap-2.5">
      <View className="flex-row items-center gap-2">
        <View className="flex-1 flex-row gap-1.5">
          {[1, 2, 3, 4].map((i) => (
            <View key={i} className={`h-1.5 flex-1 rounded-full ${i <= level ? color : 'bg-line'}`} />
          ))}
        </View>
        <Text className={`w-14 text-right font-jakarta-semibold text-xs ${t.body}`} accessibilityLabel={name ? tr('pw.strength', { name }) : undefined}>
          {name}
        </Text>
      </View>
      <View className="gap-1.5">
        {PASSWORD_RULES.map((r) => {
          const ok = r.test(password);
          return (
            <View key={r.key} className="flex-row items-center gap-2">
              <Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} size={16} className={ok ? 'text-brand-emerald' : 'text-faint'} />
              <Text className={`font-jakarta text-[13px] ${ok ? 'text-ink-2' : t.body}`}>{tr(r.key)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
