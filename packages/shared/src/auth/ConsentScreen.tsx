import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Text';

import { getConfig } from '../config';
import { type LegalDocId, termsSummaryPoints } from '../legal/documents';
import { useLegalDocument } from '../legal/useContent';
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
      accessibilityLabel={children}
      className={`flex-row items-start gap-3 rounded-2xl border p-4 active:opacity-80 ${
        checked ? 'border-brand-amber bg-brand-amber/10' : t.dark ? 'border-white/10 bg-brand-slate' : 'border-line bg-surface'
      }`}
    >
      <View
        className={`mt-0.5 h-6 w-6 items-center justify-center rounded-md border-2 ${checked ? 'border-brand-amber bg-brand-amber' : t.dark ? 'border-slate-400' : 'border-slate-400 bg-surface'}`}
      >
        {checked && <Ionicons name="checkmark" size={16} color="#0F1E36" />}
      </View>
      <Text className={`flex-1 font-jakarta-medium text-[15px] leading-[22px] ${t.label}`}>{children}</Text>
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

/** One document's plain-language summary, with a link to the full text. */
function SummaryCard({ doc, icon, title, tag, points }: { doc: LegalDocId; icon: keyof typeof Ionicons.glyphMap; title: string; tag: string; points: string[] }) {
  const router = useRouter();
  const t = useAuthTone();

  return (
    <View className={`overflow-hidden rounded-2xl border ${t.dark ? 'border-white/10 bg-brand-slate' : 'border-line bg-surface'}`}>
      <View className="gap-3 p-4">
        <View className="flex-row items-center gap-3">
          <View className={`h-10 w-10 items-center justify-center rounded-full ${t.dark ? 'bg-brand-amber/15' : 'bg-amber-50 dark:bg-amber-400/10'}`}>
            <Ionicons name={icon} size={20} color="#F59E0B" />
          </View>
          <View className="flex-1">
            <Text className={`font-jakarta-bold text-base ${t.title}`}>{title}</Text>
            <Text className="font-jakarta-medium text-xs text-faint">{tag}</Text>
          </View>
        </View>
        {points.map((p) => (
          <View key={p} className="flex-row gap-2.5">
            <View className="rounded-full bg-brand-amber" style={{ width: 5, height: 5, marginTop: 8 }} />
            <Text className={`flex-1 font-jakarta text-sm leading-[21px] ${t.body}`}>{p}</Text>
          </View>
        ))}
      </View>
      <Pressable
        onPress={() => router.push({ pathname: '/legal', params: { doc } })}
        accessibilityRole="link"
        accessibilityLabel={`Read the full ${title}`}
        className={`flex-row items-center justify-between border-t px-4 py-3.5 active:opacity-70 ${t.dark ? 'border-white/10' : 'border-line-soft'}`}
      >
        <Text className={`font-jakarta-semibold text-sm ${t.link}`}>Read the full {title}</Text>
        <Ionicons name="chevron-forward" size={16} className={t.dark ? 'text-brand-amber' : 'text-amber-700 dark:text-amber-300'} />
      </Pressable>
    </View>
  );
}

/**
 * Review and accept: plain summaries of the Terms of Service and the RA 10173 (Data Privacy Act)
 * Privacy Policy, links to both in full, and two separate boxes. Neither box is pre-ticked; both
 * are required to continue. The server records both consents with their versions at sign-up.
 */
export function ConsentScreen() {
  const router = useRouter();
  const t = useAuthTone();
  const { privacyAccepted, termsAccepted, set } = useSignupStore();
  const driver = getConfig().allowedRole === 'DRIVER';
  const ready = privacyAccepted && termsAccepted;
  const terms = useLegalDocument('terms');
  const privacy = useLegalDocument('privacy');

  return (
    <AuthScaffold title="Review and accept" subtitle="Before you ride, please read how iPasada works and how we protect your personal data.">
      <SummaryCard doc="terms" icon="document-text-outline" title="Terms of Service" tag={`Version ${terms.version}`} points={termsSummaryPoints(driver)} />
      <SummaryCard
        doc="privacy"
        icon="shield-checkmark-outline"
        title="Privacy Policy"
        tag={`Version ${privacy.version} · RA 10173, Data Privacy Act of 2012`}
        points={privacyNoticePoints(driver)}
      />

      <View className="gap-3">
        <Checkbox checked={termsAccepted} onToggle={() => set({ termsAccepted: !termsAccepted })}>
          I have read and agree to the iPasada Terms of Service.
        </Checkbox>
        <Checkbox checked={privacyAccepted} onToggle={() => set({ privacyAccepted: !privacyAccepted })}>
          I have read the Privacy Policy and consent to iPasada collecting and processing my personal data as described, under RA 10173.
        </Checkbox>
      </View>

      <View className="gap-2">
        <PrimaryButton label="Agree and continue" onPress={() => router.push('/details')} disabled={!ready} />
        <Text className={`text-center font-jakarta text-xs leading-4 ${t.body}`}>
          {ready ? 'You can read both documents again anytime under Account.' : 'Tick both boxes to continue.'}
        </Text>
      </View>
    </AuthScaffold>
  );
}
