import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { type SharedKey, useSharedT } from '../i18n';

import { type IdType, onboardingApi, type PhotoSource } from '../api';
import { ErrorBox, PrimaryButton, TextLink, useAuthTone } from '../auth/AuthScaffold';
import { authErrorMessage } from '../stores/authStore';

function fromPicker(asset: ImagePicker.ImagePickerAsset): PhotoSource {
  return { uri: asset.uri, name: asset.fileName ?? undefined, mimeType: asset.mimeType ?? undefined, file: asset.file };
}

export const ID_TYPE_LABELS: Record<IdType, string> = {
  LTO_DRIVERS_LICENSE: 'Driver’s license',
  PHILSYS_NATIONAL_ID: 'PhilSys national ID',
  PASSPORT: 'Passport',
  UMID: 'UMID',
  POSTAL_ID: 'Postal ID',
};

/** The same names, in the person's language (UMID reads the same everywhere). */
const ID_TYPE_KEYS: Partial<Record<IdType, SharedKey>> = {
  LTO_DRIVERS_LICENSE: 'kyc.license',
  PHILSYS_NATIONAL_ID: 'kyc.philsys',
  PASSPORT: 'kyc.passport',
  POSTAL_ID: 'kyc.postal',
};

/**
 * eKYC (Task 2.4): a live selfie with the front camera plus a photo of a government ID,
 * checked for liveness (95% or more) and a face match. Drivers use their LTO license (rider
 * onboarding step 2); passengers pick an ID to reach Tier 2 (Task 9.3).
 */
export function IdentityCheckScreen({ idTypes, onDone, doneLabel }: { idTypes: IdType[]; onDone: () => void; doneLabel: string }) {
  const t = useAuthTone();
  const tr = useSharedT();
  const idName = (type: IdType) => (ID_TYPE_KEYS[type] ? tr(ID_TYPE_KEYS[type]) : ID_TYPE_LABELS[type]);
  const queryClient = useQueryClient();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [idType, setIdType] = useState<IdType>(idTypes[0]);
  const [selfie, setSelfie] = useState<PhotoSource | null>(null);
  const [idPhoto, setIdPhoto] = useState<PhotoSource | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);

  const status = useQuery({ queryKey: ['kyc'], queryFn: onboardingApi.kycStatus });

  const verify = useMutation({
    mutationFn: () => onboardingApi.verifyIdentity(selfie!, idPhoto!, idType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kyc'] });
      queryClient.invalidateQueries({ queryKey: ['onboarding'] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
      queryClient.invalidateQueries({ queryKey: ['fare-estimate'] });
      onDone();
    },
    onError: () => setSelfie(null), // a failed check needs a fresh live selfie
  });

  const rejection = isAxiosError(verify.error) ? (verify.error.response?.data as { reasons?: string[] } | undefined)?.reasons : undefined;
  const idLabel = idName(idType);
  const card = 'border-line bg-surface';
  const outline = 'border-line-strong';
  const optionText = 'text-ink';

  const takeSelfie = async () => {
    const photo = await camera.current?.takePictureAsync({ quality: 0.7 });
    if (photo) setSelfie({ uri: photo.uri, mimeType: photo.format === 'png' ? 'image/png' : 'image/jpeg' });
  };

  const pickId = async (source: 'camera' | 'library') => {
    setPickError(null);
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) setIdPhoto(fromPicker(result.assets[0]));
    } catch {
      setPickError(tr('kyc.cameraFailed'));
    }
  };

  if (status.isLoading) {
    return (
      <View className={`flex-1 items-center justify-center ${t.screen}`}>
        <ActivityIndicator color={t.a.spinner} />
      </View>
    );
  }

  if (status.data?.status === 'VERIFIED') {
    return (
      <View className={`flex-1 gap-4 p-5 ${t.screen}`}>
        <View className="rounded-2xl border border-brand-emerald/40 bg-brand-emerald/10 p-4">
          <Text className={`text-lg font-semibold ${t.title}`}>{tr('kyc.verified')}</Text>
          <Text className={`mt-1 text-sm ${t.body}`}>{tr('kyc.passed', { score: status.data.liveness_score?.toFixed(1) ?? '' })}</Text>
        </View>
        <PrimaryButton label={doneLabel} onPress={onDone} />
      </View>
    );
  }

  // expo-camera on web always says canAskAgain, but a denied browser prompt does not come back.
  const cameraBlocked = !!permission && !permission.granted && (!permission.canAskAgain || (Platform.OS === 'web' && permission.status === 'denied'));

  return (
    <ScrollView className={`flex-1 ${t.screen}`} contentContainerClassName="gap-5 p-5">
      <View className="gap-2">
        <Text className={`text-base font-semibold ${t.title}`}>{tr('kyc.step1')}</Text>
        <Text className={`text-sm ${t.body}`}>{tr('kyc.step1Hint')}</Text>
        {selfie ? (
          <View className="items-center gap-2">
            <Image source={{ uri: selfie.uri }} className="h-64 w-48 rounded-2xl" accessibilityLabel={tr('kyc.yourSelfie')} />
            <TextLink label={tr('kyc.retake')} onPress={() => setSelfie(null)} />
          </View>
        ) : !permission ? (
          <ActivityIndicator color={t.a.spinner} />
        ) : !permission.granted ? (
          <View className={`gap-3 rounded-2xl border p-4 ${card}`}>
            <Text className={`text-sm ${t.body}`}>{tr('kyc.needCamera')}</Text>
            {!cameraBlocked ? (
              <PrimaryButton label={tr('kyc.allowCamera')} onPress={requestPermission} />
            ) : Platform.OS === 'web' ? (
              <ErrorBox message={tr('kyc.blockedWeb')} />
            ) : (
              <>
                <ErrorBox message={tr('kyc.blockedPhone')} />
                <PrimaryButton label={tr('kyc.openSettings')} onPress={() => Linking.openSettings()} />
              </>
            )}
          </View>
        ) : (
          <View className="gap-3">
            <View className="h-80 overflow-hidden rounded-2xl bg-black">
              <CameraView ref={camera} style={{ flex: 1 }} facing="front" mirror onCameraReady={() => setReady(true)} />
            </View>
            <PrimaryButton label={tr('kyc.takeSelfie')} onPress={takeSelfie} disabled={!ready} />
          </View>
        )}
      </View>

      <View className="gap-2">
        <Text className={`text-base font-semibold ${t.title}`}>{idTypes.length > 1 ? tr('kyc.step2Any') : tr('kyc.step2', { id: idLabel })}</Text>
        {idTypes.length > 1 && (
          <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel={tr('kyc.idType')}>
            {idTypes.map((type) => (
              <Pressable
                key={type}
                onPress={() => setIdType(type)}
                accessibilityRole="radio"
                accessibilityState={{ checked: idType === type }}
                aria-checked={idType === type}
                className={`rounded-full border px-3 py-1.5 ${idType === type ? t.a.picked : outline}`}
              >
                <Text className={`text-sm ${optionText}`}>{idName(type)}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <Text className={`text-sm ${t.body}`}>{tr('kyc.idHint')}</Text>
        {idPhoto ? (
          <View className="items-center gap-2">
            <Image source={{ uri: idPhoto.uri }} className="h-40 w-64 rounded-xl" resizeMode="contain" accessibilityLabel={tr('kyc.idPhoto', { id: idLabel })} />
            <TextLink label={tr('kyc.another')} onPress={() => setIdPhoto(null)} />
          </View>
        ) : (
          <View className="flex-row gap-3">
            <Pressable onPress={() => pickId('camera')} accessibilityRole="button" className={`flex-1 items-center rounded-xl border py-3 active:opacity-70 ${outline}`}>
              <Text className={`text-base font-medium ${optionText}`}>{tr('kyc.takePhoto')}</Text>
            </Pressable>
            <Pressable onPress={() => pickId('library')} accessibilityRole="button" className={`flex-1 items-center rounded-xl border py-3 active:opacity-70 ${outline}`}>
              <Text className={`text-base font-medium ${optionText}`}>{tr('kyc.gallery')}</Text>
            </Pressable>
          </View>
        )}
        <ErrorBox message={pickError} />
      </View>

      {rejection?.length ? (
        <View className="gap-1 rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3">
          <Text className={`text-sm font-semibold text-brand-crimson dark:text-red-400`}>{tr('kyc.notYet')}</Text>
          {rejection.map((r) => (
            <Text key={r} className={`text-sm text-brand-crimson dark:text-red-400`}>
              • {r}
            </Text>
          ))}
        </View>
      ) : (
        <ErrorBox message={verify.error ? authErrorMessage(verify.error) : null} />
      )}

      <PrimaryButton label={tr('kyc.check')} busyLabel={tr('kyc.checking')} onPress={() => verify.mutate()} disabled={!selfie || !idPhoto} busy={verify.isPending} />
    </ScrollView>
  );
}
