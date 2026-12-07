import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, driverApi, isFutureDate, type PhotoSource, type RenewableType } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, TextInput, View } from 'react-native';
import { Text } from '@itrike/shared';

import { Badge, daysUntil, Page, Pill, Section, shortDate } from '../../components/account/RiderUI';

export const RENEWABLE_LABEL: Record<RenewableType, string> = {
  LTO_LICENSE: 'Driver’s license',
  MTOP_FRANCHISE: 'MTOP franchise',
  NBI_CLEARANCE: 'NBI clearance',
};

/**
 * /me/renew?type=LTO_LICENSE: send a renewed paper (POST /driver/renewals). It counts once an
 * admin approves it; if the paper had put the account on hold, approval lets the driver work again.
 */
export function RenewScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { type: raw } = useLocalSearchParams<{ type?: string }>();
  const type: RenewableType = raw === 'MTOP_FRANCHISE' || raw === 'NBI_CLEARANCE' ? raw : 'LTO_LICENSE';
  const status = useQuery({ queryKey: ['renewals'], queryFn: driverApi.renewals });
  const [validUntil, setValidUntil] = useState('');
  const [photo, setPhoto] = useState<PhotoSource | null>(null);
  const [error, setError] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: () => driverApi.renew(type, validUntil.trim(), photo!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['renewals'] });
      router.back();
    },
    onError: (e) => setError(authErrorMessage(e)),
  });

  const pick = async (source: 'camera' | 'library') => {
    setError(null);
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) {
        const a = result.assets[0];
        setPhoto({ uri: a.uri, name: a.fileName ?? undefined, mimeType: a.mimeType ?? undefined, file: a.file });
      }
    } catch {
      setError('Could not open the camera. Choose a photo from your gallery instead.');
    }
  };

  if (status.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }

  const current = status.data?.papers.find((p) => p.document_type === type)?.expires_on ?? null;
  const days = daysUntil(current);
  const latest = status.data?.renewals.find((r) => r.document_type === type);
  const dateOk = isFutureDate(validUntil.trim());

  return (
    <Page>
      <View className="gap-1 px-1">
        <Text className="font-jakarta-extrabold text-[20px] text-ink">{RENEWABLE_LABEL[type]}</Text>
        <Text className={`font-jakarta text-[14px] ${days !== null && days < 0 ? 'text-red-600 dark:text-red-300' : 'text-muted'}`}>
          {current ? `${days !== null && days < 0 ? 'Expired' : 'Valid until'} ${shortDate(current)}` : 'No expiry date on file'}
        </Text>
      </View>

      {latest?.status === 'PENDING' && (
        <View className="flex-row items-start gap-3 rounded-2xl p-4" style={{ backgroundColor: 'rgba(245,158,11,0.15)' }}>
          <Ionicons name="time-outline" size={20} className="text-amber-600 dark:text-amber-300" />
          <Text className="flex-1 font-jakarta text-[14px] leading-5 text-ink-2">
            Your renewal (valid until {latest.expiration_date ? shortDate(latest.expiration_date) : '—'}) is being checked. Sending another one replaces it.
          </Text>
        </View>
      )}
      {latest?.status === 'REJECTED' && (
        <View className="gap-1 rounded-2xl p-4" style={{ backgroundColor: 'rgba(220,38,38,0.18)' }}>
          <Text className="font-jakarta-bold text-[15px] text-red-600 dark:text-red-300">Your last renewal wasn’t accepted</Text>
          {latest.rejection_reason && <Text className="font-jakarta text-[14px] leading-5 text-ink-2">{latest.rejection_reason}</Text>}
        </View>
      )}

      <Section title="The renewed paper" footer="Take a clear photo of the whole paper in good light. It is stored encrypted, and only iPasada staff who check papers can open it.">
        <View className="gap-4 p-4">
          <View className="gap-1.5">
            <Text className="font-jakarta-semibold text-[14px] text-ink-2">Valid until (as printed)</Text>
            <TextInput
              value={validUntil}
              onChangeText={setValidUntil}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#64748B"
              keyboardType="numbers-and-punctuation"
              accessibilityLabel="Valid until"
              className="rounded-xl border border-ink/15 px-4 py-3 font-jakarta text-base text-ink"
            />
            {validUntil.trim() !== '' && !dateOk && <Text className="font-jakarta text-[12px] text-red-600 dark:text-red-300">Use a future date as YYYY-MM-DD, for example 2029-03-15.</Text>}
          </View>
          {photo ? (
            <View className="gap-2">
              <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: 1.4, borderRadius: 12 }} resizeMode="cover" accessibilityLabel="Your renewed paper" />
              <Pressable onPress={() => setPhoto(null)} accessibilityRole="button" className="self-start">
                <Text className="font-jakarta-semibold text-[14px] text-amber-700 dark:text-amber-300">Take it again</Text>
              </Pressable>
            </View>
          ) : (
            <View className="gap-2">
              <Pill label="Take a photo" variant="secondary" onPress={() => pick('camera')} />
              <Pill label="Choose from gallery" variant="secondary" onPress={() => pick('library')} />
            </View>
          )}
        </View>
      </Section>

      {error && <Text className="px-1 font-jakarta text-[14px] text-red-600 dark:text-red-300">{error}</Text>}
      <Pill label={send.isPending ? 'Sending…' : 'Send for checking'} onPress={() => send.mutate()} disabled={!dateOk || !photo || send.isPending} />
      {latest?.status === 'APPROVED' && <Badge label={`Last renewal approved ${latest.reviewed_at ? shortDate(latest.reviewed_at) : ''}`} tone="emerald" />}
    </Page>
  );
}
