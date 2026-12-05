import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, authErrorMessage, type Consent } from '@itrike/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Share, View } from 'react-native';
import { Text } from '@itrike/shared';

import { AccountPage, Row, Section } from '../../components/account/AccountUI';

const CONSENT_LABEL: Record<string, string> = { PRIVACY_POLICY: 'Privacy notice', TERMS_OF_SERVICE: 'Terms of Service' };

const date = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

/** Saves the export as a .json file in a browser, or opens the share sheet on a phone. */
async function saveExport(data: Record<string, unknown>) {
  const json = JSON.stringify(data, null, 2);
  const name = `ipasada-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ title: name, message: json });
}

/**
 * Consents from GET /me/consents, plus the RA 10173 rights: a copy of your data
 * (GET /me/data-export), correcting it (/me/edit) and deleting the account (/me/delete).
 */
export function PrivacyScreen() {
  const router = useRouter();
  const consents = useQuery({ queryKey: ['consents'], queryFn: accountApi.consents });
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const exportData = useMutation({
    mutationFn: async () => saveExport(await accountApi.dataExport()),
    onSuccess: () => setNotice({ ok: true, text: Platform.OS === 'web' ? 'Your data was downloaded as a .json file.' : 'Your data is ready to save or send.' }),
    onError: (e) => setNotice({ ok: false, text: authErrorMessage(e) }),
  });

  // Newest acceptance of each document.
  const latest = Object.values(
    (consents.data ?? []).reduce<Record<string, Consent>>((acc, c) => {
      if (!acc[c.consent_type] || c.consented_at > acc[c.consent_type].consented_at) acc[c.consent_type] = c;
      return acc;
    }, {}),
  );

  return (
    <AccountPage>
      <View className="flex-row items-start gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-400/10 p-4">
        <Ionicons name="checkmark-circle" size={22} className="text-emerald-700 dark:text-emerald-300" />
        <View className="flex-1">
          <Text className="font-jakarta-bold text-[15px] text-ink">You gave your consent at sign-up</Text>
          <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-ink-3">
            Under RA 10173 (Data Privacy Act of 2012) you can see, correct or delete your data at any time.
          </Text>
        </View>
      </View>

      <Section title="What you agreed to">
        {consents.isLoading ? (
          <View className="items-start p-4">
            <ActivityIndicator color="#F59E0B" />
          </View>
        ) : latest.length === 0 ? (
          <Row title="No consent records found" subtitle="Contact iPasada support if this looks wrong." last />
        ) : (
          latest.map((c, i) => (
            <Row
              key={c.consent_type}
              icon={c.consent_type === 'TERMS_OF_SERVICE' ? 'document-text-outline' : 'finger-print-outline'}
              title={CONSENT_LABEL[c.consent_type] ?? c.consent_type}
              subtitle={`${c.policy_version ? `Version ${c.policy_version} · ` : ''}Agreed ${date(c.consented_at)}`}
              onPress={() => router.push({ pathname: '/me/legal', params: { doc: c.consent_type === 'TERMS_OF_SERVICE' ? 'terms' : 'privacy' } })}
              last={i === latest.length - 1}
            />
          ))
        )}
      </Section>

      <Section
        title="Your data"
        footer={
          notice ? (
            <Text className={`mt-2 px-1 font-jakarta text-[13px] leading-5 ${notice.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-brand-crimson dark:text-red-400'}`}>{notice.text}</Text>
          ) : (
            'The copy has your account, contacts, saved places, rides, ratings and consents. ID photos and GPS tracks are not included.'
          )
        }
      >
        <Row
          icon="download-outline"
          title={exportData.isPending ? 'Preparing your data…' : 'Get a copy of my data'}
          onPress={() => exportData.mutate()}
          disabled={exportData.isPending}
        />
        <Row icon="create-outline" title="Correct my details" onPress={() => router.push('/me/edit')} />
        <Row icon="trash-outline" title="Delete my account" destructive onPress={() => router.push('/me/delete')} last />
      </Section>
    </AccountPage>
  );
}
