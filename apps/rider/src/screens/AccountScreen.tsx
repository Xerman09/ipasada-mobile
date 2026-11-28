import { accountApi, LiveBadge, useAuthStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { Pressable, ScrollView, Text, View } from 'react-native';

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <View className="flex-row justify-between border-b border-white/10 py-3">
      <Text className="text-sm text-slate-400">{label}</Text>
      <Text className="text-sm font-medium text-white">{value || '—'}</Text>
    </View>
  );
}

const STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Application not sent',
  SUBMITTED: 'Waiting for your TODA',
  ENDORSED_BY_TODA: 'Waiting for iPasada approval',
  APPROVED: 'Approved',
  REJECTED: 'Sent back for changes',
  SUSPENDED: 'Suspended',
  EXPIRED: 'Documents expired',
};

export function AccountScreen() {
  const user = useAuthStore((s) => s.user)!;
  const signOut = useAuthStore((s) => s.signOut);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const profile = me.data?.driver_profile;
  const toda = me.data?.toda_membership;

  return (
    <ScrollView className="flex-1 bg-brand-slate" contentContainerClassName="gap-4 p-4">
      <View className="rounded-2xl border border-white/10 bg-brand-navy p-4">
        <Text className="text-xl font-semibold text-white">{user.full_name ?? 'Driver'}</Text>
        <Text className="text-sm text-slate-300">{user.phone_number}</Text>
        <View className="mt-3">
          <LiveBadge />
        </View>
      </View>

      <View className="rounded-2xl border border-white/10 bg-brand-navy px-4">
        <Row label="Status" value={profile ? (STATUS_LABEL[profile.verification_status] ?? profile.verification_status) : undefined} />
        <Row label="TODA" value={toda ? `${toda.toda_name} (${toda.toda_code})` : undefined} />
        <Row label="Body number" value={toda?.body_number} />
        <Row label="Tricycle" value={me.data?.active_vehicle?.plate_number} />
        <Row label="Rating" value={profile ? `${Number(profile.rating_avg).toFixed(2)} ★ · ${profile.total_trips} trips` : undefined} />
      </View>

      <Pressable onPress={signOut} accessibilityRole="button" className="items-center rounded-xl border border-white/20 px-3 py-3 active:opacity-70">
        <Text className="text-base font-medium text-white">Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}
