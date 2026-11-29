import { privacyNoticePoints } from '@itrike/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { AccountPage, Section, SoonNote } from '../../components/account/AccountUI';

/** /me/legal?doc=privacy shows the notice agreed to at sign-up; doc=terms waits for the published Terms. */
export function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const privacy = doc !== 'terms';

  return (
    <AccountPage>
      <Stack.Screen options={{ title: privacy ? 'Privacy notice' : 'Terms of Service' }} />
      {privacy ? (
        <>
          <Text className="px-1 font-jakarta text-[15px] leading-[22px] text-slate-600">
            How iPasada uses your personal data, under RA 10173 (Data Privacy Act of 2012). This is the notice you agreed to when you signed up.
          </Text>
          <Section>
            <View className="gap-3 p-4">
              {privacyNoticePoints(false).map((p) => (
                <View key={p} className="flex-row gap-2.5">
                  <View className="rounded-full bg-brand-amber" style={{ width: 6, height: 6, marginTop: 8 }} />
                  <Text className="flex-1 font-jakarta text-[15px] leading-[22px] text-brand-navy">{p}</Text>
                </View>
              ))}
            </View>
          </Section>
        </>
      ) : (
        <SoonNote>The full iPasada Terms of Service will be published here. You agreed to them when you created your account.</SoonNote>
      )}
    </AccountPage>
  );
}
