import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type IconName = keyof typeof Ionicons.glyphMap;

/** Light grey page with comfortable side gutters, used by every Account screen. */
export function AccountPage({ children, edges = false }: { children: ReactNode; edges?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-brand-canvas"
      contentContainerClassName="gap-6 px-4 pt-4"
      contentContainerStyle={{ paddingTop: edges ? insets.top + 16 : undefined, paddingBottom: insets.bottom + 32 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

/** A titled group of rows on a white card. */
export function Section({ title, footer, children }: { title?: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <View>
      {title && <Text className="mb-2 px-1 font-jakarta-bold text-[12px] uppercase tracking-[0.8px] text-slate-500">{title}</Text>}
      <View className="overflow-hidden rounded-2xl border border-slate-100 bg-white">{children}</View>
      {footer && typeof footer === 'string' ? (
        <Text className="mt-2 px-1 font-jakarta text-[13px] leading-5 text-slate-500">{footer}</Text>
      ) : (
        footer
      )}
    </View>
  );
}

type Tone = 'neutral' | 'amber' | 'emerald' | 'crimson' | 'sky';

const BADGE: Record<Tone, { box: string; text: string }> = {
  neutral: { box: 'bg-slate-100', text: 'text-slate-600' },
  amber: { box: 'bg-amber-100', text: 'text-amber-800' },
  emerald: { box: 'bg-emerald-50', text: 'text-emerald-700' },
  crimson: { box: 'bg-red-50', text: 'text-brand-crimson' },
  sky: { box: 'bg-sky-50', text: 'text-sky-700' },
};

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = BADGE[tone];
  const iconColor = { neutral: '#475569', amber: '#92400E', emerald: '#047857', crimson: '#DC2626', sky: '#0369A1' }[tone];
  return (
    <View className={`flex-row items-center gap-1 self-start rounded-full px-2.5 py-1 ${t.box}`}>
      {icon && <Ionicons name={icon} size={12} color={iconColor} />}
      <Text className={`font-jakarta-semibold text-[12px] ${t.text}`}>{label}</Text>
    </View>
  );
}

export const ComingSoon = () => <Badge label="Soon" tone="neutral" />;

/**
 * One list row: icon, title, optional subtitle, then a value, badge or chevron on the right.
 * Rows without onPress are read-only and show no chevron.
 */
export function Row({
  icon,
  title,
  subtitle,
  value,
  right,
  onPress,
  destructive,
  last,
  disabled,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string | null;
  value?: string | null;
  right?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  last?: boolean;
  disabled?: boolean;
}) {
  const body = (
    <View className={`min-h-[56px] flex-row items-center gap-3 px-4 py-3 ${last ? '' : 'border-b border-slate-100'}`}>
      {icon && (
        <View className={`size-9 items-center justify-center rounded-full ${destructive ? 'bg-red-50' : 'bg-slate-100'}`}>
          <Ionicons name={icon} size={18} color={destructive ? '#DC2626' : '#0F1E36'} />
        </View>
      )}
      <View className="flex-1">
        <Text className={`font-jakarta-semibold text-[15px] ${destructive ? 'text-brand-crimson' : disabled ? 'text-slate-400' : 'text-brand-navy'}`}>
          {title}
        </Text>
        {subtitle ? <Text className="mt-0.5 font-jakarta text-[13px] leading-[18px] text-slate-500">{subtitle}</Text> : null}
      </View>
      {value ? (
        <Text className="max-w-[55%] text-right font-jakarta-medium text-[14px] text-slate-600" numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {right}
      {onPress && !disabled && <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />}
    </View>
  );

  if (!onPress || disabled) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} className="active:bg-slate-50">
      {body}
    </Pressable>
  );
}

/** A centred icon, title and line of text, as on the Ride tab. Used for screens the backend can't fill yet. */
export function EmptyState({
  icon,
  title,
  body,
  action,
  children,
}: {
  icon: IconName;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
  children?: ReactNode;
}) {
  return (
    <View className="items-center px-6 py-10">
      <View className="size-20 items-center justify-center rounded-full bg-amber-50">
        <View className="size-14 items-center justify-center rounded-full bg-brand-amber/20">
          <Ionicons name={icon} size={28} color="#B45309" />
        </View>
      </View>
      <Text className="mt-6 text-center font-jakarta-extrabold text-[20px] tracking-[-0.4px] text-brand-navy">{title}</Text>
      <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-slate-500">{body}</Text>
      {action && <PillButton label={action.label} onPress={action.onPress} className="mt-7" />}
      {children}
    </View>
  );
}

export function PillButton({
  label,
  onPress,
  variant = 'primary',
  disabled,
  className = '',
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  className?: string;
}) {
  const box = disabled
    ? 'bg-slate-200'
    : variant === 'primary'
      ? 'bg-brand-amber'
      : variant === 'danger'
        ? 'bg-brand-crimson'
        : 'border border-slate-200 bg-white';
  const text = disabled ? 'text-slate-400' : variant === 'danger' ? 'text-white' : 'text-brand-navy';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className={`h-14 w-full max-w-[360px] items-center justify-center self-center rounded-full active:opacity-80 ${box} ${className}`}
    >
      <Text className={`font-jakarta-bold text-[16px] ${text}`}>{label}</Text>
    </Pressable>
  );
}

/** A note explaining that something needs more backend work, so a placeholder never looks broken. */
export function SoonNote({ children }: { children: string }) {
  return (
    <View className="flex-row items-start gap-2 rounded-2xl bg-slate-100 px-4 py-3">
      <Ionicons name="time-outline" size={16} color="#64748B" style={{ marginTop: 1 }} />
      <Text className="flex-1 font-jakarta text-[13px] leading-5 text-slate-600">{children}</Text>
    </View>
  );
}

/** A bottom sheet that asks before something like signing out or removing a place. */
export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive,
  busy,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable className="flex-1 justify-end bg-black/40" onPress={onCancel} accessibilityRole="button" accessibilityLabel="Close">
        <Pressable
          className="gap-3 rounded-t-3xl bg-white px-5 pt-6"
          style={{ paddingBottom: insets.bottom + 20 }}
          onPress={(e) => e.stopPropagation()}
        >
          <Text className="font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-brand-navy">{title}</Text>
          {body && <Text className="font-jakarta text-[15px] leading-[22px] text-slate-500">{body}</Text>}
          <PillButton label={busy ? 'Please wait…' : confirmLabel} onPress={onConfirm} disabled={busy} variant={destructive ? 'danger' : 'primary'} className="mt-3" />
          <PillButton label={cancelLabel} onPress={onCancel} variant="secondary" />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Initials in an amber circle, as a stand-in profile photo (the API has no photo yet). */
export function Avatar({ name, size = 64 }: { name: string | null | undefined; size?: number }) {
  const initials =
    (name ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?';
  return (
    <View className="items-center justify-center rounded-full bg-brand-amber" style={{ width: size, height: size }}>
      <Text className="font-jakarta-extrabold text-brand-navy" style={{ fontSize: size * 0.36 }}>
        {initials}
      </Text>
    </View>
  );
}
