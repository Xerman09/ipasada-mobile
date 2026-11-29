import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';

import { AccountPage, PillButton, SoonNote } from '../../components/account/AccountUI';

/**
 * Needs a backend endpoint that deletes (or anonymises) the account and its tokens, and a
 * decided retention policy for ride and SOS records. The button stays off until then.
 */
export function DeleteAccountScreen() {
  return (
    <AccountPage>
      <View className="items-center pt-4">
        <View className="size-16 items-center justify-center rounded-full bg-red-50">
          <Ionicons name="trash-outline" size={28} color="#DC2626" />
        </View>
        <Text className="mt-4 text-center font-jakarta-extrabold text-[20px] tracking-[-0.3px] text-brand-navy">Delete your iPasada account</Text>
        <Text className="mt-2 text-center font-jakarta text-[15px] leading-[22px] text-slate-500">
          Deleting your account signs you out and removes your personal data from iPasada. It can’t be undone.
        </Text>
      </View>

      <SoonNote>Deleting your account from the app is coming soon. Until then, you can ask iPasada support to delete your data (RA 10173).</SoonNote>

      <PillButton label="Delete my account" onPress={() => {}} variant="danger" disabled />
    </AccountPage>
  );
}
