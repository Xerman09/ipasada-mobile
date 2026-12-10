import { authErrorMessage, ErrorBox, Field, onboardingApi, PrimaryButton, TextLink , Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useTl } from '../../i18n';

/** Plate formats on yellow tricycle plates: 123-ABC, 1234-AB, legacy AB-1234 (the server checks too). */
const PLATE = /^(\d{3}[- ]?[A-Z]{3}|\d{4}[- ]?[A-Z]{2}|[A-Z]{2}[- ]?\d{4})$/;

/** YYYY-MM-DD more than 30 days from today (the MTOP rule from Task 3.2). */
function validForMoreThan30Days(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (date.getMonth() !== Number(m[2]) - 1) return false;
  const limit = new Date();
  limit.setHours(0, 0, 0, 0);
  limit.setDate(limit.getDate() + 30);
  return date > limit;
}

/** Step 4: the tricycle and its MTOP franchise. The TODA was chosen in step 1. */
export function VehicleTodaScreen() {
  const tl = useTl();
  const router = useRouter();
  const queryClient = useQueryClient();
  const progress = useQuery({ queryKey: ['onboarding'], queryFn: onboardingApi.progress });
  const v = progress.data?.vehicle;

  const [plate, setPlate] = useState<string | null>(null);
  const [mtop, setMtop] = useState<string | null>(null);
  const [mtopExpiry, setMtopExpiry] = useState<string | null>(null);
  const [makeModel, setMakeModel] = useState<string | null>(null);
  const [chassis, setChassis] = useState('');
  const [engine, setEngine] = useState('');

  const save = useMutation({
    mutationFn: () =>
      onboardingApi.saveVehicle({
        plate_number: (plate ?? v?.plate_number ?? '').trim(),
        mtop_number: (mtop ?? v?.mtop_number ?? '').trim(),
        mtop_expiration_date: mtopExpiry ?? v?.mtop_expiration_date?.slice(0, 10) ?? '',
        make_model: (makeModel ?? v?.make_model ?? '').trim() || undefined,
        chassis_number: chassis.trim(),
        engine_number: engine.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboarding'] });
      router.back();
    },
  });

  if (progress.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }

  const plateValue = plate ?? v?.plate_number ?? '';
  const expiryValue = mtopExpiry ?? v?.mtop_expiration_date?.slice(0, 10) ?? '';
  const valid =
    PLATE.test(plateValue.trim().toUpperCase()) &&
    (mtop ?? v?.mtop_number ?? '').trim().length > 0 &&
    validForMoreThan30Days(expiryValue) &&
    chassis.trim().length > 0 &&
    engine.trim().length > 0;

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-5 p-5" keyboardShouldPersistTaps="handled">
        <View className="rounded-2xl border border-ink/10 bg-canvas p-4">
          <Text className="text-xs font-semibold uppercase tracking-wide text-muted">TODA</Text>
          <Text className="mt-1 text-base text-ink">
            {progress.data?.toda ? tl('{name} · body number {requested_body_number}', { name: progress.data.toda.name, requested_body_number: progress.data.toda.requested_body_number }) : tl('Choose your TODA in step 1 first.')}
          </Text>
          <TextLink label={tl('Change in step 1')} onPress={() => router.push('/profile')} />
        </View>

        <Field
          label={tl('Plate number')}
          value={plateValue}
          onChangeText={(t) => setPlate(t.toUpperCase())}
          autoCapitalize="characters"
          placeholder={tl('123-ABC')}
          hint={plateValue && !PLATE.test(plateValue.trim()) ? tl('Use the yellow-plate format, for example 123-ABC or 1234-AB.') : undefined}
        />
        <Field label={tl('MTOP number')} value={mtop ?? v?.mtop_number ?? ''} onChangeText={setMtop} autoCapitalize="characters" placeholder={tl('MTOP-2026-0101')} />
        <Field
          label={tl('MTOP expiry date')}
          value={expiryValue}
          onChangeText={setMtopExpiry}
          placeholder="YYYY-MM-DD"
          maxLength={10}
          hint={expiryValue.length === 10 && !validForMoreThan30Days(expiryValue) ? tl('Your MTOP must be valid for more than 30 days. Renew it first.') : undefined}
        />
        <Field label={tl('Make and model (optional)')} value={makeModel ?? v?.make_model ?? ''} onChangeText={setMakeModel} placeholder={tl('Honda TMX 155')} />
        <Field label={tl('Chassis number')} value={chassis} onChangeText={(t) => setChassis(t.toUpperCase())} autoCapitalize="characters" hint={tl('As printed on your CR.')} />
        <Field label={tl('Engine number')} value={engine} onChangeText={(t) => setEngine(t.toUpperCase())} autoCapitalize="characters" hint={tl('As printed on your CR.')} />

        <ErrorBox message={save.error ? authErrorMessage(save.error) : null} />
        <PrimaryButton label={tl('Save tricycle')} busyLabel={tl('Saving')} onPress={() => save.mutate()} disabled={!valid || !progress.data?.toda} busy={save.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
