import { LegalDocumentView, useLegalDocument } from '@itrike/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { AccountPage } from '../../components/account/AccountUI';

/** /me/legal?doc=privacy|terms: the full Privacy Policy or Terms of Service the user accepted at sign-up. */
export function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const document = useLegalDocument(doc === 'terms' ? 'terms' : 'privacy');

  return (
    <AccountPage>
      {/* The document shows its own large title. */}
      <Stack.Screen options={{ title: '' }} />
      <LegalDocumentView doc={document} />
      <Text className="px-1 font-jakarta text-[13px] leading-5 text-slate-500">This is the version in effect now.</Text>
    </AccountPage>
  );
}
