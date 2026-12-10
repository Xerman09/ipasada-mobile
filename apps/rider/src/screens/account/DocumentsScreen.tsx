import { accountApi, type DocumentType, driverApi, onboardingApi } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Badge, daysUntil, Page, Row, Section, shortDate } from '../../components/account/RiderUI';
import { RENEWABLE_LABEL } from './RenewScreen';
import { msg, useTl } from '../../i18n';

const DOC_LABEL: Record<DocumentType, string> = {
  LTO_LICENSE: msg('LTO professional license'),
  NBI_CLEARANCE: msg('NBI clearance'),
  MTOP_FRANCHISE: msg('MTOP franchise'),
  VEHICLE_OR: msg('Vehicle OR'),
  VEHICLE_CR: msg('Vehicle CR'),
  TODA_ENDORSEMENT: msg('TODA endorsement letter'),
};

/** Expiry as a badge: red once expired, amber within 30 days. */
function Expiry({ date }: { date: string | null | undefined }) {
  const tl = useTl();
  const days = daysUntil(date);
  if (days === null) return null;
  if (days < 0) return <Badge label={tl('Expired')} tone="crimson" />;
  if (days <= 30) return <Badge label={days === 1 ? tl('1 day left') : tl('{days} days left', { days })} tone="amber" />;
  return <Badge label={tl('Valid')} tone="emerald" />;
}

/**
 * The driver's license, TODA membership, tricycle and uploaded papers with their expiry dates,
 * from GET /auth/me and GET /driver/onboarding, plus Renew a paper (GET /driver/renewals): a
 * renewed license, MTOP or NBI clearance counts once an admin checks it.
 */
export function DocumentsScreen() {
  const tl = useTl();
  const router = useRouter();
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const progress = useQuery({ queryKey: ['onboarding-progress'], queryFn: onboardingApi.progress });
  const renewals = useQuery({ queryKey: ['renewals'], queryFn: driverApi.renewals });

  if (me.isLoading || progress.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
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
      <Section title={tl('Driver')}>
        <Row title={tl('Driver code')} value={profile?.driver_code ?? '—'} />
        <Row title={tl('License number')} value={profile?.license_number ?? '—'} />
        <Row
          title={tl('License valid until')}
          value={profile?.license_expiration_date ? shortDate(profile.license_expiration_date) : '—'}
          right={<Expiry date={profile?.license_expiration_date} />}
          last
        />
      </Section>

      <Section title={tl('TODA and tricycle')}>
        <Row title="TODA" value={toda ? (toda.toda_name ?? toda.toda_code) : '—'} />
        <Row title={tl('Body number')} value={toda?.body_number ?? '—'} />
        <Row title={tl('Plate number')} value={vehicle?.plate_number ?? '—'} />
        <Row title={tl('MTOP number')} value={vehicle?.mtop_number ?? '—'} />
        <Row
          title={tl('MTOP valid until')}
          value={vehicle?.mtop_expiration_date ? shortDate(vehicle.mtop_expiration_date) : '—'}
          right={<Expiry date={vehicle?.mtop_expiration_date} />}
          last
        />
      </Section>

      <Section title={tl('Papers on file')} footer={tl('Papers from your application, with their expiry dates. Renew them below.')}>
        {docs.length === 0 ? (
          <Row title={tl('No papers on file')} last />
        ) : (
          docs.map((d, i) => (
            <Row
              key={d.id}
              icon={d.is_verified ? 'checkmark-circle-outline' : 'time-outline'}
              title={DOC_LABEL[d.document_type] ? tl(DOC_LABEL[d.document_type]) : d.document_type}
              subtitle={`${d.is_verified ? 'Checked' : 'Not checked yet'}${d.expiration_date ? ` · valid until ${shortDate(d.expiration_date)}` : ''}`}
              right={<Expiry date={d.expiration_date} />}
              last={i === docs.length - 1}
            />
          ))
        )}
      </Section>

      <Section title={tl('Renew a paper')} footer={tl('Renewed your license, MTOP or NBI clearance? Send a photo here. It counts once an admin checks it, usually within a day.')}>
        {(renewals.data?.papers ?? []).map((p, i, all) => {
          const latest = renewals.data?.renewals.find((r) => r.document_type === p.document_type);
          return (
            <Row
              key={p.document_type}
              icon="cloud-upload-outline"
              title={tl(RENEWABLE_LABEL[p.document_type])}
              subtitle={
                latest?.status === 'PENDING'
                  ? tl('Renewal being checked')
                  : latest?.status === 'REJECTED'
                    ? tl('Last renewal not accepted: tap to see why')
                    : p.expires_on
                      ? tl('Valid until {expires_on}', { expires_on: shortDate(p.expires_on) })
                      : tl('No expiry date on file')
              }
              right={latest?.status === 'PENDING' ? <Badge label={tl('Checking')} tone="amber" /> : latest?.status === 'REJECTED' ? <Badge label={tl('Not accepted')} tone="crimson" /> : <Expiry date={p.expires_on} />}
              onPress={() => router.push({ pathname: '/me/renew', params: { type: p.document_type } })}
              last={i === all.length - 1}
            />
          );
        })}
      </Section>
    </Page>
  );
}
