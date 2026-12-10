import Constants from 'expo-constants';
import * as Application from 'expo-application';

import { msg } from '../../i18n';

/** passenger_profiles.kyc_tier values. */
export const TIER_LABEL: Record<string, string> = { TIER_1_BASIC: msg('Basic'), TIER_2_VERIFIED: msg('Verified') };
export const isVerified = (tier: string | null | undefined) => tier === 'TIER_2_VERIFIED';

/** passenger_profiles.discount_type values. */
export const DISCOUNT_LABEL: Record<string, string> = { NONE: msg('None'), SENIOR: msg('Senior citizen'), PWD: 'PWD', STUDENT: msg('Student') };

/** "1.0.0 (10000)" on a phone build; the app.json version in the web preview. */
export function appVersionLabel(): string {
  const name = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '—';
  const build = Application.nativeBuildVersion;
  return build ? `${name} (${build})` : name;
}
