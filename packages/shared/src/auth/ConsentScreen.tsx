import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Text';
import { sharedT, useSharedT } from '../i18n';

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
        checked ? (t.a.passenger ? t.a.picked : 'border-brand-amber bg-brand-amber/10') : 'border-line bg-surface'
      }`}
    >
      <View
        className={`mt-0.5 h-6 w-6 items-center justify-center rounded-md border-2 ${checked ? t.a.tick : 'border-slate-400 bg-surface'}`}
      >
        {checked && <Ionicons name="checkmark" size={16} color={t.a.tickMark} />}
      </View>
      <Text className={`flex-1 font-jakarta-medium text-[15px] leading-[22px] ${t.label}`}>{children}</Text>
    </Pressable>
  );
}

/** The privacy notice the user agrees to at sign-up (also shown again under Account). */
export function privacyNoticePoints(driver: boolean): string[] {
  return [
    sharedT(driver ? 'privacy.p1driver' : 'privacy.p1'),
    ...(driver ? [] : [sharedT('privacy.p2')]),
    sharedT('privacy.p3'),
    sharedT(driver ? 'privacy.p4driver' : 'privacy.p4'),
    sharedT('privacy.p5'),
  ];
}

/** One document's plain-language summary, with a link to the full text. */
function SummaryCard({ doc, icon, title, tag, points }: { doc: LegalDocId; icon: keyof typeof Ionicons.glyphMap; title: string; tag: string; points: string[] }) {
  const router = useRouter();
  const t = useAuthTone();
  const tr = useSharedT();

  return (
    <View className={`overflow-hidden rounded-2xl border border-line bg-surface`}>
      <View className="gap-3 p-4">
        <View className="flex-row items-center gap-3">
          <View className={`h-10 w-10 items-center justify-center rounded-full ${t.a.tile}`}>
            <Ionicons name={icon} size={20} color={t.a.passenger ? t.a.iconColor : '#F59E0B'} />
          </View>
          <View className="flex-1">
            <Text className={`font-jakarta-bold text-base ${t.title}`}>{title}</Text>
            <Text className="font-jakarta-medium text-xs text-faint">{tag}</Text>
          </View>
        </View>
        {points.map((p) => (
          <View key={p} className="flex-row gap-2.5">
            <View className={`rounded-full ${t.a.dot}`} style={{ width: 5, height: 5, marginTop: 8 }} />
            <Text className={`flex-1 font-jakarta text-sm leading-[21px] ${t.body}`}>{p}</Text>
          </View>
        ))}
      </View>
      <Pressable
        onPress={() => router.push({ pathname: '/legal', params: { doc } })}
        accessibilityRole="link"
        accessibilityLabel={tr('consent.readFull', { title })}
        className={`flex-row items-center justify-between border-t px-4 py-3.5 active:opacity-70 border-line-soft`}
      >
        <Text className={`font-jakarta-semibold text-sm ${t.link}`}>{tr('consent.readFull', { title })}</Text>
        <Ionicons name="chevron-forward" size={16} className={t.a.link} />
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
  const tr = useSharedT();

  return (
    <AuthScaffold title={tr('consent.title')} subtitle={tr('consent.sub')}>
      <SummaryCard doc="terms" icon="document-text-outline" title={tr('consent.terms')} tag={tr('consent.version', { v: terms.version })} points={termsSummaryPoints(driver)} />
      <SummaryCard
        doc="privacy"
        icon="shield-checkmark-outline"
        title={tr('consent.privacy')}
        tag={tr('consent.privacyTag', { v: privacy.version })}
        points={privacyNoticePoints(driver)}
      />

      <View className="gap-3">
        <Checkbox checked={termsAccepted} onToggle={() => set({ termsAccepted: !termsAccepted })}>
          {tr('consent.agreeTerms')}
        </Checkbox>
        <Checkbox checked={privacyAccepted} onToggle={() => set({ privacyAccepted: !privacyAccepted })}>
          {tr('consent.agreePrivacy')}
        </Checkbox>
      </View>

      <View className="gap-2">
        <PrimaryButton label={tr('consent.agreeContinue')} onPress={() => router.push('/details')} disabled={!ready} />
        <Text className={`text-center font-jakarta text-xs leading-4 ${t.body}`}>
          {ready ? tr('consent.readAgain') : tr('consent.tickBoth')}
        </Text>
      </View>
    </AuthScaffold>
  );
}
