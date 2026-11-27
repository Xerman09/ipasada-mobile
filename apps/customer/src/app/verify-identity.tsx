import { IdentityCheckScreen } from '@itrike/shared';
import { useRouter } from 'expo-router';

/** Tier 2 verification for passengers, opened from the upgrade prompt on the fare sheet. */
export default function VerifyIdentityRoute() {
  const router = useRouter();

  return (
    <IdentityCheckScreen
      idTypes={['PHILSYS_NATIONAL_ID', 'LTO_DRIVERS_LICENSE', 'PASSPORT', 'UMID', 'POSTAL_ID']}
      doneLabel="Back to my ride"
      onDone={() => router.back()}
    />
  );
}
