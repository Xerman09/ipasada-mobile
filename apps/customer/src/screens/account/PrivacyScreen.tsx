import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { AccountPage, ComingSoon, Row, Section } from '../../components/account/AccountUI';

/**
 * Consent is recorded at sign-up (user_consents) and required to have an account, so it is
 * shown as given. Reading the record and the data-subject requests need new endpoints.
 */
export function PrivacyScreen() {
  const router = useRouter();
  return (
    <AccountPage>
      <View className="flex-row items-start gap-3 rounded-2xl bg-emerald-50 p-4">
        <Ionicons name="checkmark-circle" size={22} color="#047857" />
        <View className="flex-1">
          <Text className="font-jakarta-bold text-[15px] text-brand-navy">You gave your consent at sign-up</Text>
          <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-slate-600">
            You agreed to the privacy notice (RA 10173, Data Privacy Act of 2012) and the Terms of Service when you created your account.
          </Text>
        </View>
      </View>

      <Section title="Read again">
        <Row icon="finger-print-outline" title="Privacy notice" onPress={() => router.push({ pathname: '/me/legal', params: { doc: 'privacy' } })} />
        <Row icon="document-text-outline" title="Terms of Service" onPress={() => router.push({ pathname: '/me/legal', params: { doc: 'terms' } })} last />
      </Section>

      <Section title="Your data" footer="Under RA 10173 you can ask to see, correct or delete your data at any time. Doing it from the app is coming soon.">
        <Row icon="download-outline" title="Get a copy of my data" disabled right={<ComingSoon />} />
        <Row icon="create-outline" title="Correct my details" disabled right={<ComingSoon />} />
        <Row icon="trash-outline" title="Delete my account" destructive onPress={() => router.push('/me/delete')} last />
      </Section>
    </AccountPage>
  );
}
