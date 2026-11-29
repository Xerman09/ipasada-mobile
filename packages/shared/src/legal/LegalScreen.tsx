import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getConfig } from '../config';
import { LEGAL_DOCUMENTS } from './documents';
import { LegalDocumentView } from './LegalDocumentView';

/** /legal?doc=terms|privacy: the full document, readable before sign-up (opened from the consent step). */
export function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const insets = useSafeAreaInsets();
  const dark = getConfig().app === 'rider';
  const document = LEGAL_DOCUMENTS[doc === 'privacy' ? 'privacy' : 'terms'];

  return (
    <ScrollView
      className={dark ? 'bg-brand-navy' : 'bg-brand-canvas'}
      contentContainerClassName="px-5 pt-2"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
    >
      <Stack.Screen options={{ title: '' }} />
      <LegalDocumentView doc={document} dark={dark} />
    </ScrollView>
  );
}
