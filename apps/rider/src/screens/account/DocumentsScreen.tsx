import { accountApi, type DocumentType, onboardingApi } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Badge, daysUntil, Page, Row, Section, shortDate } from '../../components/account/RiderUI';

const DOC_LABEL: Record<DocumentType, string> = {
  LTO_LICENSE: 'LTO professional license',
  NBI_CLEARANCE: 'NBI clearance',
  MTOP_FRANCHISE: 'MTOP franchise',
  VEHICLE_OR: 'Vehicle OR',
  VEHICLE_CR: 'Vehicle CR',
  TODA_ENDORSEMENT: 'TODA endorsement letter',
};

/** Expiry as a badge: red once expired, amber within 30 days. */
function Expiry({ date }: { date: string | null | undefined }) {
  const days = daysUntil(date);
  if (days === null) return null;
  if (days < 0) return <Badge label="Expired" tone="crimson" />;
  if (days <= 30) return <Badge label={`${days} day${days === 1 ? '' : 's'} left`} tone="amber" />;
  return <Badge label="Valid" tone="emerald" />;
}

/**
 * The driver's license, TODA membership, tricycle and uploaded papers with their expiry dates,
 * from GET /auth/me and GET /driver/onboarding. Changes go through support, since an admin
 * re-checks them.
 */
export function DocumentsScreen() {
  const router = useRouter();
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const progress = useQuery({ queryKey: ['onboarding-progress'], queryFn: onboardingApi.progress });

  if (me.isLoading || progress.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-slate">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }

  const profile = me.data?.driver_profile;
  const toda = me.data?.toda_membership;
  const vehicle = me.data?.active_vehicle;
  const docs = progress.data?.documents ?? [];

  return (
    <Page>
      <Section title="Driver">
        <Row title="Driver code" value={profile?.driver_code ?? '—'} />
        <Row title="License number" value={profile?.license_number ?? '—'} />
        <Row
          title="License valid until"
          value={profile?.license_expiration_date ? shortDate(profile.license_expiration_date) : '—'}
          right={<Expiry date={profile?.license_expiration_date} />}
          last
        />
      </Section>

      <Section title="TODA and tricycle">
        <Row title="TODA" value={toda ? (toda.toda_name ?? toda.toda_code) : '—'} />
        <Row title="Body number" value={toda?.body_number ?? '—'} />
        <Row title="Plate number" value={vehicle?.plate_number ?? '—'} />
        <Row title="MTOP number" value={vehicle?.mtop_number ?? '—'} />
        <Row
          title="MTOP valid until"
          value={vehicle?.mtop_expiration_date ? shortDate(vehicle.mtop_expiration_date) : '—'}
          right={<Expiry date={vehicle?.mtop_expiration_date} />}
          last
        />
      </Section>

      <Section title="Papers on file" footer="Renewed your license, MTOP or another paper? Tell iPasada support. They’ll tell you how to send the new copy, and an admin checks it before it counts.">
        {docs.length === 0 ? (
          <Row title="No papers on file" last />
        ) : (
          docs.map((d, i) => (
            <Row
              key={d.id}
              icon={d.is_verified ? 'checkmark-circle-outline' : 'time-outline'}
              title={DOC_LABEL[d.document_type] ?? d.document_type}
              subtitle={`${d.is_verified ? 'Checked' : 'Not checked yet'}${d.expiration_date ? ` · valid until ${shortDate(d.expiration_date)}` : ''}`}
              right={<Expiry date={d.expiration_date} />}
              last={i === docs.length - 1}
            />
          ))
        )}
      </Section>

      <Section>
        <Row icon="chatbubble-ellipses-outline" title="Update my papers" subtitle="Tell iPasada support about a renewed paper" onPress={() => router.push({ pathname: '/me/support/new', params: { category: 'ACCOUNT' } })} last />
      </Section>
    </Page>
  );
}
