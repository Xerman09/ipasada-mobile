import { accountApi, ID_TYPE_LABELS, useAuthStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { AccountPage, Avatar, Badge, PillButton, Row, Section, SoonNote } from '../../components/account/AccountUI';
import { DISCOUNT_LABEL, isVerified, TIER_LABEL } from '../../components/account/labels';

/**
 * Personal details from GET /auth/me and the latest identity check from GET /kyc/status.
 * Editing waits for a profile-update endpoint; until then the button explains why it is off.
 */
export function MyInformationScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const kyc = useQuery({ queryKey: ['kyc-status'], queryFn: accountApi.kycStatus });

  const data = me.data ?? user;
  const profile = me.data?.passenger_profile;
  const tier = profile?.kyc_tier ?? kyc.data?.kyc_tier;
  const verified = isVerified(tier);
  const check = kyc.data;

  const kycValue = !check
    ? null
    : check.status === 'VERIFIED'
      ? 'Verified'
      : check.status === 'REJECTED'
        ? 'Not approved'
        : 'Not yet submitted';

  return (
    <AccountPage>
      <View className="items-center gap-2 pt-2">
        <Avatar name={data.full_name} size={80} />
        <Text className="mt-2 font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-brand-navy">{data.full_name ?? 'Passenger'}</Text>
        {tier && (
          <Badge
            label={verified ? 'Verified passenger' : `${TIER_LABEL[tier] ?? tier} account`}
            tone={verified ? 'emerald' : 'neutral'}
            icon={verified ? 'shield-checkmark' : 'person-outline'}
          />
        )}
      </View>

      <Section title="Personal details">
        <Row title="First name" value={data.first_name || '—'} />
        {data.middle_name ? <Row title="Middle name" value={data.middle_name} /> : null}
        <Row title="Last name" value={data.last_name || '—'} />
        <Row title="Mobile number" value={data.phone_number} last />
      </Section>

      <Section title="Fares">
        <Row
          title="Fare discount"
          value={profile ? (DISCOUNT_LABEL[profile.discount_type] ?? profile.discount_type) : '—'}
          right={profile && profile.discount_type !== 'NONE' && !profile.discount_id_verified ? <Badge label="ID not checked" tone="amber" /> : null}
          last={!profile?.no_show_strike_count}
        />
        {profile && profile.no_show_strike_count > 0 && (
          <Row title="Missed pickups" subtitle="Times a driver waited and you didn’t board" value={String(profile.no_show_strike_count)} last />
        )}
      </Section>

      <Section
        title="Identity verification"
        footer={
          check?.status === 'REJECTED' && check.reasons?.length ? (
            <View className="mt-2 gap-1 px-1">
              {check.reasons.map((r) => (
                <Text key={r} className="font-jakarta text-[13px] leading-5 text-brand-crimson">
                  • {r}
                </Text>
              ))}
            </View>
          ) : (
            'Tier 2 lets you book cash rides that would otherwise need prepayment, such as rides between 9 PM and 5 AM.'
          )
        }
      >
        {kyc.isLoading ? (
          <View className="items-start px-4 py-4">
            <ActivityIndicator color="#F59E0B" />
          </View>
        ) : (
          <>
            <Row
              title="Status"
              value={kycValue}
              right={check?.status === 'VERIFIED' ? <Badge label="Tier 2" tone="emerald" icon="checkmark" /> : null}
              last={!check?.id_type}
            />
            {check?.id_type && <Row title="ID used" value={ID_TYPE_LABELS[check.id_type] ?? check.id_type} last />}
          </>
        )}
      </Section>

      {!verified && <PillButton label={check?.status === 'REJECTED' ? 'Try verifying again' : 'Verify my identity'} onPress={() => router.push('/verify-identity')} />}

      <View className="gap-3">
        <PillButton label="Edit details" onPress={() => {}} variant="secondary" disabled />
        <SoonNote>
          Editing your name and details from the app is coming soon. Your birthday, sex, email and home address from sign-up are saved, and will show here
          once the app can load them.
        </SoonNote>
      </View>
    </AccountPage>
  );
}
