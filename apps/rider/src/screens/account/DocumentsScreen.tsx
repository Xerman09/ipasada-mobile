import { accountApi, type DocumentType, driverApi, onboardingApi } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Badge, daysUntil, Page, Row, Section, shortDate } from '../../components/account/RiderUI';
import { RENEWABLE_LABEL } from './RenewScreen';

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
 * from GET /auth/me and GET /driver/onboarding, plus Renew a paper (GET /driver/renewals): a
 * renewed license, MTOP or NBI clearance counts once an admin checks it.
 */
export function DocumentsScreen() {
  const router = useRouter();
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const progress = useQuery({ queryKey: ['onboarding-progress'], queryFn: onboardingApi.progress });
  const renewals = useQuery({ queryKey: ['renewals'], queryFn: driverApi.renewals });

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

      <Section title="Papers on file" footer="Papers from your application, with their expiry dates. Renew them below.">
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

      <Section title="Renew a paper" footer="Renewed your license, MTOP or NBI clearance? Send a photo here. It counts once an admin checks it, usually within a day.">
        {(renewals.data?.papers ?? []).map((p, i, all) => {
          const latest = renewals.data?.renewals.find((r) => r.document_type === p.document_type);
          return (
            <Row
              key={p.document_type}
              icon="cloud-upload-outline"
              title={RENEWABLE_LABEL[p.document_type]}
              subtitle={
                latest?.status === 'PENDING'
                  ? 'Renewal being checked'
                  : latest?.status === 'REJECTED'
                    ? 'Last renewal not accepted: tap to see why'
                    : p.expires_on
                      ? `Valid until ${shortDate(p.expires_on)}`
                      : 'No expiry date on file'
              }
              right={latest?.status === 'PENDING' ? <Badge label="Checking" tone="amber" /> : latest?.status === 'REJECTED' ? <Badge label="Not accepted" tone="crimson" /> : <Expiry date={p.expires_on} />}
              onPress={() => router.push({ pathname: '/me/renew', params: { type: p.document_type } })}
              last={i === all.length - 1}
            />
          );
        })}
      </Section>
    </Page>
  );
}
