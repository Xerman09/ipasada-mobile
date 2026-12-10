import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, discountApi, type DiscountType, ErrorBox, Field, isFutureDate, type PhotoSource } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

import { AccountPage, Badge, PillButton, Section, Spinner } from '../../components/account/AccountUI';
import { msg, useTl } from '../../i18n';

const TYPES: { id: DiscountType; title: string; hint: string }[] = [
  { id: 'SENIOR', title: msg('Senior citizen'), hint: msg('60 or older, with an OSCA senior citizen ID') },
  { id: 'PWD', title: msg('Person with disability'), hint: msg('With a PWD ID from your city or municipality') },
  { id: 'STUDENT', title: msg('Student'), hint: msg('With a school ID valid for this school year') },
];
const TITLE = Object.fromEntries(TYPES.map((t) => [t.id, t.title])) as Record<DiscountType, string>;

const longDate = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
};

/**
 * Account → Fare discount: send a photo of a senior, PWD or student ID (POST /me/discount).
 * An admin checks it in the portal; once approved the fare is 20% off.
 */
export function FareDiscountScreen() {
  const tl = useTl();
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ['discount'], queryFn: discountApi.status });
  const [type, setType] = useState<DiscountType | null>(null);
  const [idNumber, setIdNumber] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [photo, setPhoto] = useState<PhotoSource | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const send = useMutation({
    mutationFn: () => discountApi.apply({ discount_type: type!, id_number: idNumber.trim(), id_expires_on: validUntil.trim() || undefined }, photo!),
    onSuccess: (data) => {
      queryClient.setQueryData(['discount'], data);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      setFormOpen(false);
      setPhoto(null);
      setIdNumber('');
      setValidUntil('');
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
        <Spinner size="large" />
      </View>
    );
  }

  const active = status.data?.active;
  const latest = status.data?.latest_application;
  const pending = latest?.status === 'PENDING';
  const rejected = latest?.status === 'REJECTED';
  const showForm = formOpen || (!active && !pending);
  const needsExpiry = type === 'STUDENT';
  const valid = !!type && idNumber.trim().length >= 4 && !!photo && (!needsExpiry || isFutureDate(validUntil.trim())) && (validUntil.trim() === '' || isFutureDate(validUntil.trim()));

  return (
    <AccountPage>
      {active && (
        <View className="flex-row items-start gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-400/10 p-4">
          <Ionicons name="checkmark-circle" size={22} className="text-emerald-700 dark:text-emerald-300" />
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[15px] text-ink">{tl('20% off every ride')}</Text>
            <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-ink-3">
              {active.expires_on
                ? tl('{type} discount, until {date}. It’s already taken off the fares you see.', { type: tl(TITLE[active.discount_type]), date: longDate(active.expires_on) })
                : tl('{type} discount. It’s already taken off the fares you see.', { type: tl(TITLE[active.discount_type]) })}
            </Text>
          </View>
        </View>
      )}

      {pending && latest && (
        <Section title={tl('Your request')}>
          <View className="gap-2 p-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-jakarta-bold text-[15px] text-ink">{tl(TITLE[latest.discount_type])}</Text>
              <Badge label={tl('Being checked')} tone="amber" />
            </View>
            <Text className="font-jakarta text-[13px] leading-5 text-muted">{tl('ID ending in {id_number_last4}. We usually check within a day and will notify you.', { id_number_last4: latest.id_number_last4 })}</Text>
          </View>
        </Section>
      )}

      {rejected && latest && !formOpen && (
        <View className="gap-1 rounded-2xl bg-red-50 dark:bg-red-400/10 p-4">
          <Text className="font-jakarta-bold text-[15px] text-brand-crimson dark:text-red-400">{tl('We couldn’t approve your {discount_type} discount', { discount_type: tl(TITLE[latest.discount_type]).toLowerCase() })}</Text>
          {latest.rejection_reason && <Text className="font-jakarta text-[13px] leading-5 text-red-700 dark:text-red-300">{latest.rejection_reason}</Text>}
          <Text className="font-jakarta text-[13px] leading-5 text-red-700 dark:text-red-300">{tl('Fix it below and send it again.')}</Text>
        </View>
      )}

      {showForm ? (
        <>
          <Section title={tl('Which discount?')}>
            {TYPES.map((t, i) => {
              const on = t.id === type;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setType(t.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-surface-2 ${i === TYPES.length - 1 ? '' : 'border-b border-line-soft'}`}
                >
                  <View className="flex-1">
                    <Text className="font-jakarta-semibold text-[15px] text-ink">{tl(t.title)}</Text>
                    <Text className="font-jakarta text-[13px] text-muted">{tl(t.hint)}</Text>
                  </View>
                  <View
                    className="rounded-full border-2"
                    style={{ width: 22, height: 22, borderColor: on ? '#047857' : '#CBD5E1', backgroundColor: on ? '#047857' : 'transparent' }}
                  />
                </Pressable>
              );
            })}
          </Section>

          <Section title={tl('Your ID')} footer={tl('We keep only the last 4 characters of the number. The photo is stored encrypted and only iPasada staff who check discounts can open it.')}>
            <View className="gap-4 p-4">
              <Field label={tl('ID number')} value={idNumber} onChangeText={setIdNumber} autoCapitalize="characters" placeholder={tl('As printed on the card')} />
              <Field
                label={needsExpiry ? tl('Valid until') : tl('Valid until (if the ID has a date)')}
                value={validUntil}
                onChangeText={setValidUntil}
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
                hint={validUntil.trim() !== '' && !isFutureDate(validUntil.trim()) ? tl('Use a future date as YYYY-MM-DD, for example 2027-06-30.') : undefined}
              />
              {photo ? (
                <View className="gap-2">
                  <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: 1.6, borderRadius: 12 }} resizeMode="cover" accessibilityLabel={tl('Your ID photo')} />
                  <Pressable onPress={() => setPhoto(null)} accessibilityRole="button" className="self-start">
                    <Text className="font-jakarta-semibold text-[14px] text-primary">{tl('Take it again')}</Text>
                  </Pressable>
                </View>
              ) : (
                <View className="flex-row gap-2">
                  <PillButton label={tl('Take a photo')} variant="secondary" onPress={() => pick('camera')} className="flex-1" />
                  <PillButton label={tl('From gallery')} variant="secondary" onPress={() => pick('library')} className="flex-1" />
                </View>
              )}
            </View>
          </Section>

          <ErrorBox message={error} />
          <PillButton label={send.isPending ? tl('Sending…') : tl('Send for checking')} onPress={() => send.mutate()} disabled={!valid || send.isPending} />
          <Text className="px-1 font-jakarta text-[13px] leading-5 text-muted">{tl('Carry the same ID when you ride. Using someone else’s ID can get your account suspended.')}</Text>
        </>
      ) : (
        <PillButton label={active ? tl('Change or renew my discount') : tl('Send a different ID')} variant="secondary" onPress={() => setFormOpen(true)} />
      )}
    </AccountPage>
  );
}
