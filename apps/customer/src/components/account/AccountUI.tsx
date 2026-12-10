import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { ActivityIndicator, type ActivityIndicatorProps, Modal, Pressable, ScrollView, View } from 'react-native';
import { Text, useTheme } from '@itrike/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTl, tlNow } from '../../i18n';

export type IconName = keyof typeof Ionicons.glyphMap;

/** Loading spinner in the passenger app's emerald (mint in dark mode). */
export function Spinner(props: ActivityIndicatorProps) {
  const { colors } = useTheme();
  return <ActivityIndicator color={colors.primary} {...props} />;
}

/** Light grey page with comfortable side gutters, used by every Account screen. */
export function AccountPage({ children, edges = false }: { children: ReactNode; edges?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-canvas"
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
      {title && <Text className="mb-2 px-1 font-jakarta-bold text-[12px] uppercase tracking-[0.8px] text-muted">{title}</Text>}
      <View className="overflow-hidden rounded-2xl border border-line-soft bg-surface">{children}</View>
      {footer && typeof footer === 'string' ? (
        <Text className="mt-2 px-1 font-jakarta text-[13px] leading-5 text-muted">{footer}</Text>
      ) : (
        footer
      )}
    </View>
  );
}

type Tone = 'neutral' | 'amber' | 'emerald' | 'crimson' | 'sky';

const BADGE: Record<Tone, { box: string; text: string }> = {
  neutral: { box: 'bg-surface-3', text: 'text-ink-3' },
  amber: { box: 'bg-gold-tint', text: 'text-gold-ink dark:text-gold-icon' },
  emerald: { box: 'bg-emerald-50 dark:bg-emerald-400/10', text: 'text-emerald-700 dark:text-emerald-300' },
  crimson: { box: 'bg-red-50 dark:bg-red-400/10', text: 'text-brand-crimson dark:text-red-400' },
  sky: { box: 'bg-sky-50 dark:bg-sky-400/10', text: 'text-sky-700 dark:text-sky-300' },
};

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = BADGE[tone];
  return (
    <View className={`flex-row items-center gap-1 self-start rounded-full px-2.5 py-1 ${t.box}`}>
      {icon && <Ionicons name={icon} size={12} className={t.text} />}
      <Text className={`font-jakarta-semibold text-[12px] ${t.text}`}>{label}</Text>
    </View>
  );
}

export const ComingSoon = () => <Badge label={tlNow('Soon')} tone="neutral" />;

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
    <View className={`min-h-[56px] flex-row items-center gap-3 px-4 py-3 ${last ? '' : 'border-b border-line-soft'}`}>
      {icon && (
        <View className={`size-9 items-center justify-center rounded-full ${destructive ? 'bg-red-50 dark:bg-red-400/10' : 'bg-surface-3'}`}>
          <Ionicons name={icon} size={18} className={destructive ? 'text-brand-crimson dark:text-red-400' : 'text-ink'} />
        </View>
      )}
      <View className="flex-1">
        <Text className={`font-jakarta-semibold text-[15px] ${destructive ? 'text-brand-crimson dark:text-red-400' : disabled ? 'text-faint' : 'text-ink'}`}>
          {title}
        </Text>
        {subtitle ? <Text className="mt-0.5 font-jakarta text-[13px] leading-[18px] text-muted">{subtitle}</Text> : null}
      </View>
      {value ? (
        <Text className="max-w-[55%] text-right font-jakarta-medium text-[14px] text-ink-3" numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {right}
      {onPress && !disabled && <Ionicons name="chevron-forward" size={18} className="text-line-strong dark:text-faint" />}
    </View>
  );

  if (!onPress || disabled) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} className="active:bg-surface-2">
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
      <View className="size-20 items-center justify-center rounded-full bg-gold-tint/60">
        <View className="size-14 items-center justify-center rounded-full bg-gold-tint">
          <Ionicons name={icon} size={28} className="text-gold-icon" />
        </View>
      </View>
      <Text className="mt-6 text-center font-jakarta-extrabold text-[20px] tracking-[-0.4px] text-ink">{title}</Text>
      <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-muted">{body}</Text>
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
    ? 'bg-line'
    : variant === 'primary'
      ? 'bg-primary'
      : variant === 'danger'
        ? 'bg-brand-crimson'
        : 'border border-line bg-surface';
  const text = disabled ? 'text-faint' : variant === 'danger' ? 'text-white' : variant === 'primary' ? 'text-on-primary' : 'text-ink';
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
    <View className="flex-row items-start gap-2 rounded-2xl bg-surface-3 px-4 py-3">
      <Ionicons name="time-outline" size={16} className="text-muted" style={{ marginTop: 1 }} />
      <Text className="flex-1 font-jakarta text-[13px] leading-5 text-ink-3">{children}</Text>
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
  const tl = useTl();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 justify-end">
        {/* The dimmed backdrop closes the sheet. It sits beside the sheet, not around it, so the
            sheet's buttons are not buttons inside a button (the web build warned about that). */}
        <Pressable className="absolute inset-0 bg-black/40" onPress={onCancel} accessibilityRole="button" accessibilityLabel={tl('Close')} />
        <View className="gap-3 rounded-t-3xl bg-surface px-5 pt-6" style={{ paddingBottom: insets.bottom + 20 }}>
          <Text className="font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-ink">{title}</Text>
          {body && <Text className="font-jakarta text-[15px] leading-[22px] text-muted">{body}</Text>}
          <PillButton label={busy ? tl('Please wait…') : confirmLabel} onPress={onConfirm} disabled={busy} variant={destructive ? 'danger' : 'primary'} className="mt-3" />
          <PillButton label={cancelLabel} onPress={onCancel} variant="secondary" />
        </View>
      </View>
    </Modal>
  );
}

/** Initials in an emerald circle, as a stand-in profile photo (the API has no photo yet). */
export function Avatar({ name, size = 64 }: { name: string | null | undefined; size?: number }) {
  const initials =
    (name ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?';
  return (
    <View className="items-center justify-center rounded-full bg-primary" style={{ width: size, height: size }}>
      <Text className="font-jakarta-extrabold text-on-primary" style={{ fontSize: size * 0.36 }}>
        {initials}
      </Text>
    </View>
  );
}
