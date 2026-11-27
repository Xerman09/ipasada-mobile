import { IdentityCheckScreen } from '@itrike/shared';
import { useRouter } from 'expo-router';

/** Step 2: a live selfie and the LTO license, checked by the eKYC service. */
export function LivenessCameraScreen() {
  const router = useRouter();

  return <IdentityCheckScreen idTypes={['LTO_DRIVERS_LICENSE']} doneLabel="Back to my application" onDone={() => router.back()} />;
}
