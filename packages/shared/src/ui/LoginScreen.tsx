import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentRef, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authErrorMessage, useAuthStore } from '../stores/authStore';

/** Accepts 09171234567, 9171234567, 639171234567 or +639171234567 and returns +639171234567. */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('63')) return `+${digits}`;
  if (digits.startsWith('0')) return `+63${digits.slice(1)}`;
  return `+63${digits}`;
}

type IconName = keyof typeof Ionicons.glyphMap;
type TextInputHandle = ComponentRef<typeof TextInput>;

interface Props {
  appName: string;
  tagline: string;
  /** "dark" for the rider app (deep navy card), "light" for the passenger app (white card). */
  tone: 'dark' | 'light';
  /** Three short selling points shown under the tagline. */
  highlights?: { icon: IconName; label: string }[];
  /** Small label next to the wordmark, e.g. "Rider". */
  badge?: string;
  /** Extra actions under the Sign in button, e.g. "Use a code instead". */
  footer?: ReactNode;
}

const AMBER = '#F59E0B';
const NAVY = '#0F1E36';

/** A deep navy hero with the brand, then a raised sign-in card. Shared by both apps. */
export function LoginScreen({ appName, tagline, tone, highlights = [], badge, footer }: Props) {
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

  // A short rise-and-fade on open.
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [enter]);
  const rise = (from: number) => ({ opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] });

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
    <SafeAreaView edges={['bottom']} className={`flex-1 ${dark ? 'bg-[#0A1628]' : 'bg-brand-canvas'}`}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView contentContainerClassName="grow" keyboardShouldPersistTaps="handled" bounces={false}>
          {/* Hero */}
          <View className="overflow-hidden rounded-b-[36px] bg-brand-navy px-6 pb-20 pt-16">
            <Backdrop />
            <Animated.View style={rise(12)} className="mx-auto w-full max-w-[440px]">
              <View className="flex-row items-center gap-3">
                <View className="size-14 items-center justify-center rounded-2xl bg-brand-amber" style={glow(AMBER, 18, 0.55)}>
                  <Text className="text-2xl font-extrabold tracking-tight text-brand-navy">iT</Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <Text className="text-[28px] font-bold tracking-tight text-white">{appName}</Text>
                  {badge && (
                    <View className="rounded-full border border-brand-amber/40 bg-brand-amber/15 px-2.5 py-0.5">
                      <Text className="text-[11px] font-bold uppercase tracking-[1.5px] text-brand-amber">{badge}</Text>
                    </View>
                  )}
                </View>
              </View>

              <Text className="mt-7 text-[32px] font-bold leading-[38px] tracking-tight text-white">Welcome back.</Text>
              <Text className="mt-2 text-base leading-6 text-slate-300">{tagline}</Text>

              {highlights.length > 0 && (
                <View className="mt-6 flex-row flex-wrap gap-2">
                  {highlights.map((h) => (
                    <View key={h.label} className="flex-row items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5">
                      <Ionicons name={h.icon} size={13} color={AMBER} />
                      <Text className="text-xs font-medium text-slate-200">{h.label}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Animated.View>
          </View>

          {/* Sign-in card */}
          <Animated.View style={rise(28)} className="-mt-12 w-full max-w-[440px] self-center px-5">
            <View
              className={`gap-5 rounded-[28px] border p-6 ${dark ? 'border-white/10 bg-[#13243F]' : 'border-slate-200/70 bg-white'}`}
              style={glow('#020617', 32, dark ? 0.5 : 0.12, 16)}
            >
              <View>
                <Text className={`text-xl font-bold tracking-tight ${dark ? 'text-white' : 'text-brand-navy'}`}>Sign in</Text>
                <Text className={`mt-1 text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Use the mobile number on your iTrike account.</Text>
              </View>

              <LuxField
                dark={dark}
                id="phone"
                label="Mobile number"
                icon="call-outline"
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

              <LuxField
                dark={dark}
                id="password"
                ref={passwordRef}
                label="Password"
                icon="lock-closed-outline"
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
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
                    className="p-1"
                  >
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={dark ? '#94A3B8' : '#64748B'} />
                  </Pressable>
                }
              />

              {error && (
                <View accessibilityRole="alert" className="flex-row gap-2.5 rounded-2xl border border-brand-crimson/30 bg-brand-crimson/10 p-3.5">
                  <Ionicons name="alert-circle" size={18} color={dark ? '#FCA5A5' : '#DC2626'} />
                  <Text className={`flex-1 text-sm leading-5 ${dark ? 'text-red-200' : 'text-brand-crimson'}`}>{error}</Text>
                </View>
              )}

              <Pressable
                onPress={submit}
                disabled={!canSubmit}
                accessibilityRole="button"
                accessibilityLabel="Sign in"
                accessibilityState={{ disabled: !canSubmit, busy }}
                className={`h-14 flex-row items-center justify-center gap-2 rounded-2xl active:scale-[0.98] active:opacity-90 ${
                  canSubmit || busy ? 'bg-brand-amber' : dark ? 'bg-white/[0.07]' : 'bg-slate-100'
                }`}
                style={canSubmit ? glow(AMBER, 20, 0.45, 8) : undefined}
              >
                {busy ? <ActivityIndicator color={NAVY} /> : null}
                <Text className={`text-base font-bold ${canSubmit || busy ? 'text-brand-navy' : dark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {busy ? 'Signing in…' : 'Sign in'}
                </Text>
                {!busy && <Ionicons name="arrow-forward" size={18} color={canSubmit ? NAVY : dark ? '#64748B' : '#94A3B8'} />}
              </Pressable>

              {footer}
            </View>

            <View className="mb-8 mt-6 flex-row items-center justify-center gap-1.5 px-4">
              <Ionicons name="shield-checkmark" size={14} color={dark ? '#64748B' : '#94A3B8'} />
              <Text className={`shrink text-center text-xs leading-4 ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
                Your data is protected under the Data Privacy Act (RA 10173)
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Soft amber light and faint "dispatch radar" rings behind the hero. */
function Backdrop() {
  return (
    <View pointerEvents="none" className="absolute inset-0">
      <View className="absolute -right-24 -top-24 size-72 rounded-full bg-brand-amber/25" style={blur(70)} />
      <View className="absolute -bottom-32 -left-20 size-72 rounded-full bg-sky-500/15" style={blur(80)} />
      {[180, 280, 380, 480].map((size) => (
        <View
          key={size}
          className="absolute rounded-full border border-white/[0.06]"
          style={{ width: size, height: size, right: -size / 2 + 40, top: -size / 2 + 60 }}
        />
      ))}
      <View className="absolute right-[38px] top-[58px] size-1.5 rounded-full bg-brand-amber" style={glow(AMBER, 8, 0.9)} />
    </View>
  );
}

type LuxFieldProps = TextInputProps & {
  dark: boolean;
  id: string;
  label: string;
  icon: IconName;
  prefix?: string;
  trailing?: ReactNode;
  ref?: Ref<TextInputHandle>;
};

/** A tall field with a leading icon, an optional prefix and an amber focus ring. */
function LuxField({ dark, id, label, icon, prefix, trailing, ref, onFocus, onBlur, ...input }: LuxFieldProps) {
  const [focused, setFocused] = useState(false);
  const muted = dark ? '#64748B' : '#94A3B8';

  return (
    <View className="gap-2">
      <Text nativeID={`${id}-label`} className={`text-[13px] font-semibold ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
        {label}
      </Text>
      <View
        className={`h-14 flex-row items-center rounded-2xl border px-4 ${
          focused ? 'border-brand-amber' : dark ? 'border-white/10' : 'border-slate-200'
        } ${dark ? 'bg-[#0B1A30]' : 'bg-slate-50'}`}
        style={focused ? glow(AMBER, 10, 0.25) : undefined}
      >
        <Ionicons name={icon} size={18} color={focused ? AMBER : muted} />
        {prefix && (
          <View className={`ml-3 border-r pr-3 ${dark ? 'border-white/10' : 'border-slate-200'}`}>
            <Text className={`text-base font-semibold ${dark ? 'text-slate-200' : 'text-brand-navy'}`}>{prefix}</Text>
          </View>
        )}
        <TextInput
          ref={ref}
          accessibilityLabelledBy={`${id}-label`}
          accessibilityLabel={label}
          placeholderTextColor={muted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={`ml-3 h-full flex-1 text-base ${dark ? 'text-white' : 'text-brand-navy'}`}
          style={Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined}
          {...input}
        />
        {trailing}
      </View>
    </View>
  );
}

/** A coloured shadow that reads as a glow (boxShadow on web, shadow* on iOS, elevation on Android). */
function glow(color: string, radius: number, opacity: number, offsetY = 0) {
  return Platform.select({
    web: { boxShadow: `0px ${offsetY}px ${radius * 2}px ${hexToRgba(color, opacity)}` } as object,
    ios: { shadowColor: color, shadowOpacity: opacity, shadowRadius: radius, shadowOffset: { width: 0, height: offsetY } },
    default: { elevation: Math.min(12, Math.round(radius / 3)), shadowColor: color },
  });
}

/** Real blur on web; on phones the low-opacity circle alone gives the soft light. */
function blur(px: number) {
  return Platform.OS === 'web' ? ({ filter: `blur(${px}px)` } as object) : undefined;
}

function hexToRgba(hex: string, alpha: number) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
