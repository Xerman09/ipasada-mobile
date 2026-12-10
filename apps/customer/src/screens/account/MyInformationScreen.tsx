import { accountApi, ID_TYPE_LABELS, useAuthStore , Text } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { AccountPage, Avatar, Badge, PillButton, Row, Section, Spinner } from '../../components/account/AccountUI';
import { DISCOUNT_LABEL, isVerified, TIER_LABEL } from '../../components/account/labels';
import { msg, useTl } from '../../i18n';

const SEX_LABEL = { MALE: msg('Male'), FEMALE: msg('Female') } as const;

/** 1995-08-21 => Aug 21, 1995 (read as a calendar date, not a UTC instant). */
function formatBirthday(value: string | null | undefined): string {
  const m = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!m) return '—';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/**
 * Personal details from GET /auth/me and the latest identity check from GET /kyc/status.
 * "Edit details" opens /me/edit (PATCH /me/profile).
 */
export function MyInformationScreen() {
  const tl = useTl();
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const kyc = useQuery({ queryKey: ['kyc-status'], queryFn: accountApi.kycStatus });

  const data = me.data ?? user;
  const profile = me.data?.passenger_profile;
  const tier = profile?.kyc_tier ?? kyc.data?.kyc_tier;
  const verified = isVerified(tier);
  const check = kyc.data;
  const address = [profile?.address_street, profile?.address_barangay, profile?.address_city].filter(Boolean).join(', ');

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
        <Text className="mt-2 font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-ink">{data.full_name ?? tl('Passenger')}</Text>
        {tier && (
          <Badge
            label={verified ? tl('Verified passenger') : tl('{tier} account', { tier: TIER_LABEL[tier] ? tl(TIER_LABEL[tier]) : tier })}
            tone={verified ? 'emerald' : 'neutral'}
            icon={verified ? 'shield-checkmark' : 'person-outline'}
          />
        )}
      </View>

      <Section title={tl('Personal details')}>
        <Row title={tl('First name')} value={data.first_name || '—'} />
        {data.middle_name ? <Row title={tl('Middle name')} value={data.middle_name} /> : null}
        <Row title={tl('Last name')} value={data.last_name || '—'} />
        <Row title={tl('Mobile number')} value={data.phone_number} />
        <Row title={tl('Birthday')} value={formatBirthday(me.data?.birth_date)} />
        <Row title={tl('Sex')} value={me.data?.sex ? tl(SEX_LABEL[me.data.sex]) : '—'} />
        <Row title={tl('Email')} value={me.data?.email || '—'} last />
      </Section>

      <Section title={tl('Home address')}>
        <Row title={address || '—'} last />
      </Section>

      <Section title={tl('Fares')}>
        <Row
          title={tl('Fare discount')}
          onPress={() => router.push('/me/discount')}
          value={profile ? (DISCOUNT_LABEL[profile.discount_type] ? tl(DISCOUNT_LABEL[profile.discount_type]) : profile.discount_type) : '—'}
          right={profile && profile.discount_type !== 'NONE' && !profile.discount_id_verified ? <Badge label={tl('ID not checked')} tone="amber" /> : null}
          last={!profile?.no_show_strike_count}
        />
        {profile && profile.no_show_strike_count > 0 && (
          <Row title={tl('Missed pickups')} subtitle={tl('Times a driver waited and you didn’t board')} value={String(profile.no_show_strike_count)} last />
        )}
      </Section>

      <Section
        title={tl('Identity verification')}
        footer={
          check?.status === 'REJECTED' && check.reasons?.length ? (
            <View className="mt-2 gap-1 px-1">
              {check.reasons.map((r) => (
                <Text key={r} className="font-jakarta text-[13px] leading-5 text-brand-crimson dark:text-red-400">
                  • {r}
                </Text>
              ))}
            </View>
          ) : (
            tl('Tier 2 lets you book cash rides that would otherwise need prepayment, such as rides between 9 PM and 5 AM.')
          )
        }
      >
        {kyc.isLoading ? (
          <View className="items-start px-4 py-4">
            <Spinner />
          </View>
        ) : (
          <>
            <Row
              title={tl('Status')}
              value={kycValue}
              right={check?.status === 'VERIFIED' ? <Badge label="Tier 2" tone="emerald" icon="checkmark" /> : null}
              last={!check?.id_type}
            />
            {check?.id_type && <Row title={tl('ID used')} value={ID_TYPE_LABELS[check.id_type] ? tl(ID_TYPE_LABELS[check.id_type]) : check.id_type} last />}
          </>
        )}
      </Section>

      {!verified && <PillButton label={check?.status === 'REJECTED' ? tl('Try verifying again') : tl('Verify my identity')} onPress={() => router.push('/verify-identity')} />}

      <PillButton label={tl('Edit details')} onPress={() => router.push('/me/edit')} variant="secondary" disabled={!me.data} />
    </AccountPage>
  );
}
