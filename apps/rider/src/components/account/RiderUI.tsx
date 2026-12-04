import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type IconName = keyof typeof Ionicons.glyphMap;

/** The rider app's dark page with side gutters, used by every Account screen. */
export function Page({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView className="flex-1 bg-brand-slate" contentContainerClassName="gap-6 px-4 pt-4" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

/** A titled group of rows on a navy card. */
export function Section({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  return (
    <View>
      {title && <Text className="mb-2 px-1 font-jakarta-bold text-[12px] uppercase tracking-[0.8px] text-slate-400">{title}</Text>}
      <View className="overflow-hidden rounded-2xl border border-white/10 bg-brand-navy">{children}</View>
      {footer && <Text className="mt-2 px-1 font-jakarta text-[13px] leading-5 text-slate-400">{footer}</Text>}
    </View>
  );
}

type Tone = 'neutral' | 'amber' | 'emerald' | 'crimson';
const TONE: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: 'rgba(255,255,255,0.08)', fg: '#CBD5E1' },
  amber: { bg: 'rgba(245,158,11,0.18)', fg: '#FCD34D' },
  emerald: { bg: 'rgba(16,185,129,0.18)', fg: '#6EE7B7' },
  crimson: { bg: 'rgba(220,38,38,0.2)', fg: '#FCA5A5' },
};

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = TONE[tone];
  return (
    <View className="flex-row items-center gap-1 self-start rounded-full px-2.5 py-1" style={{ backgroundColor: t.bg }}>
      {icon && <Ionicons name={icon} size={12} color={t.fg} />}
      <Text className="font-jakarta-semibold text-[12px]" style={{ color: t.fg }}>
        {label}
      </Text>
    </View>
  );
}

export function Row({
  icon,
  title,
  subtitle,
  value,
  right,
  onPress,
  destructive,
  last,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string | null;
  value?: string | null;
  right?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  last?: boolean;
}) {
  const body = (
    <View className={`min-h-[56px] flex-row items-center gap-3 px-4 py-3 ${last ? '' : 'border-b border-white/10'}`}>
      {icon && (
        <View className="items-center justify-center rounded-full" style={{ width: 36, height: 36, backgroundColor: destructive ? 'rgba(220,38,38,0.2)' : 'rgba(255,255,255,0.08)' }}>
          <Ionicons name={icon} size={18} color={destructive ? '#FCA5A5' : '#F59E0B'} />
        </View>
      )}
      <View className="flex-1">
        <Text className={`font-jakarta-semibold text-[15px] ${destructive ? 'text-red-300' : 'text-white'}`}>{title}</Text>
        {subtitle ? <Text className="mt-0.5 font-jakarta text-[13px] leading-[18px] text-slate-400">{subtitle}</Text> : null}
      </View>
      {value ? (
        <Text className="max-w-[55%] text-right font-jakarta-medium text-[14px] text-slate-300" numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {right}
      {onPress && <Ionicons name="chevron-forward" size={18} color="#64748B" />}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} className="active:bg-white/5">
      {body}
    </Pressable>
  );
}

export function Pill({
  label,
  onPress,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  const bg = disabled ? 'rgba(255,255,255,0.08)' : variant === 'primary' ? '#F59E0B' : variant === 'danger' ? '#DC2626' : 'transparent';
  const fg = disabled ? '#64748B' : variant === 'primary' ? '#0F1E36' : '#FFFFFF';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={`h-14 w-full items-center justify-center rounded-full active:opacity-80 ${variant === 'secondary' && !disabled ? 'border border-white/20' : ''}`}
      style={{ backgroundColor: bg }}
    >
      <Text className="font-jakarta-bold text-[16px]" style={{ color: fg }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Empty({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <View className="items-center px-6 py-10">
      <View className="items-center justify-center rounded-full" style={{ width: 64, height: 64, backgroundColor: 'rgba(245,158,11,0.15)' }}>
        <Ionicons name={icon} size={28} color="#F59E0B" />
      </View>
      <Text className="mt-5 text-center font-jakarta-extrabold text-[19px] text-white">{title}</Text>
      <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-slate-400">{body}</Text>
    </View>
  );
}

/** A bottom sheet that asks before signing out. */
export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable className="flex-1 justify-end bg-black/50" onPress={onCancel} accessibilityRole="button" accessibilityLabel="Close">
        <Pressable className="gap-3 rounded-t-3xl bg-brand-navy px-5 pt-6" style={{ paddingBottom: insets.bottom + 20 }} onPress={(e) => e.stopPropagation()}>
          <Text className="font-jakarta-extrabold text-[20px] text-white">{title}</Text>
          {body && <Text className="font-jakarta text-[15px] leading-[22px] text-slate-300">{body}</Text>}
          <View className="mt-3 gap-3">
            <Pill label={busy ? 'Please wait…' : confirmLabel} onPress={onConfirm} disabled={busy} variant="danger" />
            <Pill label="Cancel" onPress={onCancel} variant="secondary" />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** "2027-03-01" → days until that date (negative once past), read as a calendar day. */
export function daysUntil(ymd: string | null | undefined): number | null {
  const m = ymd ? /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd) : null;
  if (!m) return null;
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export const shortDate = (ymdOrIso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymdOrIso);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(ymdOrIso);
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const peso = (n: number) => `₱${n.toFixed(2)}`;
