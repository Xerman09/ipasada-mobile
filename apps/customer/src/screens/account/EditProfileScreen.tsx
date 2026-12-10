import { accountApi, authErrorMessage, Choice, ErrorBox, Field, isBirthday, type Me, useAuthStore } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { AccountPage, PillButton, Section, SoonNote, Spinner } from '../../components/account/AccountUI';
import { isVerified } from '../../components/account/labels';
import { useTl } from '../../i18n';

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** PATCH /me/profile. Loads /auth/me first so the form starts filled in. */
export function EditProfileScreen() {
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  if (!me.data) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <Spinner size="large" />
      </View>
    );
  }
  return <EditForm me={me.data} />;
}

function EditForm({ me }: { me: Me }) {
  const tl = useTl();
  const router = useRouter();
  const queryClient = useQueryClient();
  const profile = me.passenger_profile;
  const locked = isVerified(profile?.kyc_tier);

  const [first, setFirst] = useState(me.first_name ?? '');
  const [middle, setMiddle] = useState(me.middle_name ?? '');
  const [last, setLast] = useState(me.last_name ?? '');
  const [birthday, setBirthday] = useState(me.birth_date ?? '');
  const [sex, setSex] = useState<'MALE' | 'FEMALE' | null>(me.sex ?? null);
  const [email, setEmail] = useState(me.email ?? '');
  const [street, setStreet] = useState(profile?.address_street ?? '');
  const [barangay, setBarangay] = useState(profile?.address_barangay ?? '');
  const [city, setCity] = useState(profile?.address_city ?? '');
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () =>
      accountApi.updateProfile({
        first_name: first.trim(),
        middle_name: middle.trim() || undefined,
        last_name: last.trim(),
        birth_date: birthday.trim(),
        sex: sex!,
        email: email.trim() || null,
        address_street: street.trim() || undefined,
        address_barangay: barangay.trim(),
        address_city: city.trim(),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['me'], data);
      // The header name comes from the auth store.
      const user = useAuthStore.getState().user;
      if (user) useAuthStore.setState({ user: { ...user, full_name: data.full_name, first_name: data.first_name, middle_name: data.middle_name, last_name: data.last_name } });
      router.back();
    },
    onError: (e) => setError(authErrorMessage(e)),
  });

  const valid =
    first.trim() !== '' &&
    last.trim() !== '' &&
    isBirthday(birthday.trim()) &&
    !!sex &&
    (email.trim() === '' || isEmail(email)) &&
    barangay.trim() !== '' &&
    city.trim() !== '';

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AccountPage>
        {locked && <SoonNote>{tl('Your name and birthday match your verified ID, so they can’t be changed here. Contact iPasada support if they are wrong.')}</SoonNote>}

        <Section title={tl('Name')}>
          <View className="gap-4 p-4">
            <Field label={tl('First name')} value={first} onChangeText={setFirst} editable={!locked} autoComplete="given-name" />
            <Field label={tl('Middle name (optional)')} value={middle} onChangeText={setMiddle} editable={!locked} autoComplete="additional-name" />
            <Field label={tl('Last name')} value={last} onChangeText={setLast} editable={!locked} autoComplete="family-name" />
          </View>
        </Section>

        <Section title={tl('About you')}>
          <View className="gap-4 p-4">
            <Field
              label={tl('Birthday')}
              value={birthday}
              onChangeText={setBirthday}
              editable={!locked}
              placeholder="YYYY-MM-DD"
              keyboardType="numbers-and-punctuation"
              hint={birthday.trim() !== '' && !isBirthday(birthday.trim()) ? tl('Use YYYY-MM-DD, for example 1995-08-21.') : undefined}
            />
            <Choice
              label={tl('Sex')}
              value={sex}
              onChange={setSex}
              options={[
                { value: 'FEMALE', label: tl('Female') },
                { value: 'MALE', label: tl('Male') },
              ]}
            />
            <Field
              label={tl('Email (optional)')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              hint={email.trim() !== '' && !isEmail(email) ? tl('Check the email address.') : tl('For ride receipts and account recovery.')}
            />
          </View>
        </Section>

        <Section title={tl('Home address')}>
          <View className="gap-4 p-4">
            <Field label={tl('Street (optional)')} value={street} onChangeText={setStreet} placeholder={tl('12 Mabini St')} autoComplete="street-address" />
            <Field label={tl('Barangay')} value={barangay} onChangeText={setBarangay} placeholder={tl('Poblacion')} />
            <Field label={tl('City or town')} value={city} onChangeText={setCity} placeholder={tl('Tanauan')} />
          </View>
        </Section>

        <ErrorBox message={error} />
        <PillButton label={save.isPending ? tl('Saving…') : tl('Save changes')} onPress={() => save.mutate()} disabled={!valid || save.isPending} />
      </AccountPage>
    </KeyboardAvoidingView>
  );
}
