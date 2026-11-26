import { accountApi, LiveBadge, useAuthStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { Pressable, ScrollView, Text, View } from 'react-native';

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <View className="flex-row justify-between border-b border-slate-100 py-3">
      <Text className="text-sm text-slate-500">{label}</Text>
      <Text className="text-sm font-medium text-brand-navy">{value || '—'}</Text>
    </View>
  );
}

const TIER_LABEL: Record<string, string> = { TIER_1_BASIC: 'Basic', TIER_2_VERIFIED: 'Verified (Tier 2)' };
const DISCOUNT_LABEL: Record<string, string> = { NONE: 'None', SENIOR: 'Senior citizen', PWD: 'PWD', STUDENT: 'Student' };

export function AccountScreen() {
  const user = useAuthStore((s) => s.user)!;
  const signOut = useAuthStore((s) => s.signOut);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const profile = me.data?.passenger_profile;

  return (
    <ScrollView className="flex-1 bg-brand-canvas" contentContainerClassName="gap-4 p-4">
      <View className="rounded-2xl border border-slate-200 bg-white p-4">
        <Text className="text-xl font-semibold text-brand-navy">{user.full_name ?? 'Passenger'}</Text>
        <Text className="text-sm text-slate-500">{user.phone_number}</Text>
        <View className="mt-3">
          <LiveBadge tone="light" />
        </View>
      </View>

      <View className="rounded-2xl border border-slate-200 bg-white px-4">
        <Row label="Identity" value={profile ? (TIER_LABEL[profile.kyc_tier] ?? profile.kyc_tier) : undefined} />
        <Row label="Fare discount" value={profile ? (DISCOUNT_LABEL[profile.discount_type] ?? profile.discount_type) : undefined} />
        {profile?.is_suspended && <Row label="Booking" value="Suspended" />}
      </View>

      <Pressable onPress={signOut} accessibilityRole="button" className="items-center rounded-xl border border-slate-300 bg-white px-3 py-3 active:opacity-70">
        <Text className="text-base font-medium text-brand-navy">Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}
