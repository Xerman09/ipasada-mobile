import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { getConfig } from '../config';
import { AuthScaffold, PrimaryButton, useAuthTone } from './AuthScaffold';
import { useSignupStore } from './signupStore';

function Checkbox({ checked, onToggle, children }: { checked: boolean; onToggle: () => void; children: string }) {
  const t = useAuthTone();

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      aria-checked={checked}
      className="flex-row items-start gap-3 py-1 active:opacity-80"
    >
      <View
        className={`mt-0.5 h-6 w-6 items-center justify-center rounded-md border-2 ${checked ? 'border-brand-amber bg-brand-amber' : t.dark ? 'border-slate-400' : 'border-slate-400 bg-white'}`}
      >
        {checked && <Text className="text-sm font-bold text-brand-navy">✓</Text>}
      </View>
      <Text className={`flex-1 text-base ${t.label}`}>{children}</Text>
    </Pressable>
  );
}

/** The privacy notice the user agrees to at sign-up (also shown again under Account). */
export function privacyNoticePoints(driver: boolean): string[] {
  return [
    driver
      ? 'Your name and mobile number, to create and secure your account.'
      : 'Your name, mobile number, birthday, sex and email (if you give one), to create and secure your account.',
    ...(driver ? [] : ['Your home address and one emergency contact. If you press SOS, that contact gets a text with a live link to your ride.']),
    'Your location during trips, so your ride can be matched, tracked and kept safe. Detailed GPS tracks are deleted after 90 days unless an SOS was raised.',
    driver
      ? 'Your selfie, driver’s license and tricycle papers, so your TODA and iPasada can verify you. They are stored encrypted and only reviewers can open them.'
      : 'A selfie and ID only if you choose to verify your identity for some rides.',
    'You can ask to see, correct or delete your data at any time. Contact iPasada support.',
  ];
}

/**
 * Explicit, separate consent to the RA 10173 (Data Privacy Act) notice and the Terms of
 * Service. Neither box is pre-ticked; both are required to continue.
 */
export function ConsentScreen() {
  const router = useRouter();
  const t = useAuthTone();
  const { privacyAccepted, termsAccepted, set } = useSignupStore();
  const driver = getConfig().allowedRole === 'DRIVER';

  const points = privacyNoticePoints(driver);

  return (
    <AuthScaffold title="Your privacy" subtitle="Please read how iPasada uses your data (RA 10173, Data Privacy Act of 2012).">
      <View className={`gap-2 rounded-2xl border p-4 ${t.dark ? 'border-white/10 bg-brand-slate' : 'border-slate-200 bg-white'}`}>
        {points.map((p) => (
          <View key={p} className="flex-row gap-2">
            <Text className={`text-sm ${t.body}`}>•</Text>
            <Text className={`flex-1 text-sm ${t.body}`}>{p}</Text>
          </View>
        ))}
      </View>

      <View className="gap-3">
        <Checkbox checked={privacyAccepted} onToggle={() => set({ privacyAccepted: !privacyAccepted })}>
          I have read the privacy notice and agree to iPasada processing my personal data as described (RA 10173).
        </Checkbox>
        <Checkbox checked={termsAccepted} onToggle={() => set({ termsAccepted: !termsAccepted })}>
          I agree to the iPasada Terms of Service.
        </Checkbox>
      </View>

      <PrimaryButton label="Continue" onPress={() => router.push('/details')} disabled={!privacyAccepted || !termsAccepted} />
    </AuthScaffold>
  );
}
