import { accountApi, type AuthUser, authErrorMessage, ErrorBox, Field, isFutureDate, onboardingApi, PrimaryButton, useAuthStore } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';
import { useTl } from '../../i18n';

/** Name parts saved at sign-up; older accounts only have a full name, split at the last space. */
function nameParts(user: AuthUser): { first: string; middle: string; last: string } {
  if (user.first_name || user.last_name) return { first: user.first_name ?? '', middle: user.middle_name ?? '', last: user.last_name ?? '' };
  const full = (user.full_name ?? '').trim();
  const cut = full.lastIndexOf(' ');
  return cut > 0 ? { first: full.slice(0, cut), middle: '', last: full.slice(cut + 1) } : { first: full, middle: '', last: '' };
}

/** Step 1: personal details, LTO license, and the TODA the driver is applying to. */
export function ProfileScreen() {
  const user = useAuthStore((s) => s.user)!;
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const progress = useQuery({ queryKey: ['onboarding'], queryFn: onboardingApi.progress });
  const todas = useQuery({ queryKey: ['todas'], queryFn: onboardingApi.todas });

  if (!me.data || !progress.data || !todas.data) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }

  // The form mounts once the data is here, prefilled with what the driver entered at sign-up or saved before.
  return (
    <ProfileForm
      todas={todas.data}
      initial={{
        ...nameParts(user),
        license: me.data.driver_profile?.license_number ?? '',
        expiry: me.data.driver_profile?.license_expiration_date?.slice(0, 10) ?? '',
        todaId: progress.data.toda?.toda_id ?? null,
        body: progress.data.toda?.requested_body_number ?? '',
      }}
    />
  );
}

interface ProfileFormProps {
  todas: { id: string; name: string; code: string; lgu_municipality: string }[];
  initial: { first: string; middle: string; last: string; license: string; expiry: string; todaId: string | null; body: string };
}

function ProfileForm({ todas, initial }: ProfileFormProps) {
  const tl = useTl();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [first, setFirst] = useState(initial.first);
  const [middle, setMiddle] = useState(initial.middle);
  const [last, setLast] = useState(initial.last);
  const [email, setEmail] = useState('');
  const [license, setLicense] = useState(initial.license);
  const [expiry, setExpiry] = useState(initial.expiry);
  const [todaId, setTodaId] = useState<string | null>(initial.todaId);
  const [body, setBody] = useState(initial.body);

  const save = useMutation({
    mutationFn: () =>
      onboardingApi.saveProfile({
        first_name: first.trim(),
        middle_name: middle.trim() || undefined,
        last_name: last.trim(),
        email: email.trim() || undefined,
        license_number: license.trim().toUpperCase(),
        license_expiration_date: expiry,
        toda_id: todaId!,
        requested_body_number: body.trim().toUpperCase(),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['onboarding'], data);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      router.back();
    },
  });

  const valid =
    first.trim() !== '' &&
    last.trim() !== '' &&
    /^[A-Za-z0-9-]{5,50}$/.test(license.trim()) &&
    isFutureDate(expiry) &&
    !!todaId &&
    /^[A-Za-z0-9_-]{1,30}$/.test(body.trim());

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-5 p-5" keyboardShouldPersistTaps="handled">
        <Field label={tl('First name')} value={first} onChangeText={setFirst} autoComplete="given-name" textContentType="givenName" />
        <Field label={tl('Middle name (optional)')} value={middle} onChangeText={setMiddle} autoComplete="additional-name" textContentType="middleName" />
        <Field label={tl('Last name')} value={last} onChangeText={setLast} autoComplete="family-name" textContentType="familyName" />
        <Field
          label={tl('Email (optional)')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="you@example.com"
        />
        <Field
          label={tl('Driver’s license number')}
          value={license}
          onChangeText={(v) => setLicense(v.toUpperCase())}
          autoCapitalize="characters"
          placeholder="N01-23-456789"
        />
        <Field
          label={tl('License expiry date')}
          value={expiry}
          onChangeText={setExpiry}
          placeholder="YYYY-MM-DD"
          maxLength={10}
          hint={expiry.length === 10 && !isFutureDate(expiry) ? tl('Your license must still be valid. Use YYYY-MM-DD.') : undefined}
        />

        <View className="gap-2">
          <Text className="text-sm font-medium text-ink-2">{tl('Your TODA')}</Text>
          {todas.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTodaId(t.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: todaId === t.id }}
              className={`rounded-xl border-2 px-4 py-3 active:opacity-80 ${todaId === t.id ? 'border-brand-amber bg-brand-amber/10' : 'border-ink/10 bg-canvas'}`}
            >
              <Text className="text-base font-medium text-ink">{t.name}</Text>
              <Text className="text-sm text-muted">
                {t.code} · {t.lgu_municipality}
              </Text>
            </Pressable>
          ))}
        </View>

        <Field
          label={tl('Body number')}
          value={body}
          onChangeText={(v) => setBody(v.toUpperCase())}
          autoCapitalize="characters"
          placeholder="T-021"
          hint={tl('The number painted on your tricycle. Your TODA president confirms it.')}
        />

        <ErrorBox message={save.error ? authErrorMessage(save.error) : null} />
        <PrimaryButton label={tl('Save and continue')} busyLabel={tl('Saving')} onPress={() => save.mutate()} disabled={!valid} busy={save.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
