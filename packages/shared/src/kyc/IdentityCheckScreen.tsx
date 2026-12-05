import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';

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

/**
 * eKYC (Task 2.4): a live selfie with the front camera plus a photo of a government ID,
 * checked for liveness (95% or more) and a face match. Drivers use their LTO license (rider
 * onboarding step 2); passengers pick an ID to reach Tier 2 (Task 9.3).
 */
export function IdentityCheckScreen({ idTypes, onDone, doneLabel }: { idTypes: IdType[]; onDone: () => void; doneLabel: string }) {
  const t = useAuthTone();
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
  const idLabel = ID_TYPE_LABELS[idType];
  const card = t.dark ? 'border-white/10 bg-brand-slate' : 'border-line bg-surface';
  const outline = t.dark ? 'border-white/20' : 'border-line-strong';
  const optionText = t.dark ? 'text-white' : 'text-ink';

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
      setPickError('Could not open the camera. Choose a photo from your gallery instead.');
    }
  };

  if (status.isLoading) {
    return (
      <View className={`flex-1 items-center justify-center ${t.screen}`}>
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }

  if (status.data?.status === 'VERIFIED') {
    return (
      <View className={`flex-1 gap-4 p-5 ${t.screen}`}>
        <View className="rounded-2xl border border-brand-emerald/40 bg-brand-emerald/10 p-4">
          <Text className={`text-lg font-semibold ${t.title}`}>Identity verified</Text>
          <Text className={`mt-1 text-sm ${t.body}`}>Your selfie check passed ({status.data.liveness_score?.toFixed(1)}% liveness).</Text>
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
        <Text className={`text-base font-semibold ${t.title}`}>1. Take a live selfie</Text>
        <Text className={`text-sm ${t.body}`}>Face the camera in good light, without a cap or sunglasses.</Text>
        {selfie ? (
          <View className="items-center gap-2">
            <Image source={{ uri: selfie.uri }} className="h-64 w-48 rounded-2xl" accessibilityLabel="Your selfie" />
            <TextLink label="Retake selfie" onPress={() => setSelfie(null)} />
          </View>
        ) : !permission ? (
          <ActivityIndicator color="#F59E0B" />
        ) : !permission.granted ? (
          <View className={`gap-3 rounded-2xl border p-4 ${card}`}>
            <Text className={`text-sm ${t.body}`}>iPasada needs the camera for a live selfie. Photos from your gallery are not accepted for this step.</Text>
            {!cameraBlocked ? (
              <PrimaryButton label="Allow camera" onPress={requestPermission} />
            ) : Platform.OS === 'web' ? (
              <ErrorBox message="Camera access is blocked. Allow the camera for this site in your browser settings, then reload the page." />
            ) : (
              <>
                <ErrorBox message="Camera access is turned off for iPasada. Turn it on in your phone settings, then come back." />
                <PrimaryButton label="Open settings" onPress={() => Linking.openSettings()} />
              </>
            )}
          </View>
        ) : (
          <View className="gap-3">
            <View className="h-80 overflow-hidden rounded-2xl bg-black">
              <CameraView ref={camera} style={{ flex: 1 }} facing="front" mirror onCameraReady={() => setReady(true)} />
            </View>
            <PrimaryButton label="Take selfie" onPress={takeSelfie} disabled={!ready} />
          </View>
        )}
      </View>

      <View className="gap-2">
        <Text className={`text-base font-semibold ${t.title}`}>2. Photo of your {idTypes.length > 1 ? 'ID' : idLabel.toLowerCase()}</Text>
        {idTypes.length > 1 && (
          <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel="ID type">
            {idTypes.map((type) => (
              <Pressable
                key={type}
                onPress={() => setIdType(type)}
                accessibilityRole="radio"
                accessibilityState={{ checked: idType === type }}
                aria-checked={idType === type}
                className={`rounded-full border px-3 py-1.5 ${idType === type ? 'border-brand-amber bg-brand-amber/15' : outline}`}
              >
                <Text className={`text-sm ${optionText}`}>{ID_TYPE_LABELS[type]}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <Text className={`text-sm ${t.body}`}>The front of the card, flat, with all corners showing and no glare.</Text>
        {idPhoto ? (
          <View className="items-center gap-2">
            <Image source={{ uri: idPhoto.uri }} className="h-40 w-64 rounded-xl" resizeMode="contain" accessibilityLabel={`Your ${idLabel} photo`} />
            <TextLink label="Choose another photo" onPress={() => setIdPhoto(null)} />
          </View>
        ) : (
          <View className="flex-row gap-3">
            <Pressable onPress={() => pickId('camera')} accessibilityRole="button" className={`flex-1 items-center rounded-xl border py-3 active:opacity-70 ${outline}`}>
              <Text className={`text-base font-medium ${optionText}`}>Take photo</Text>
            </Pressable>
            <Pressable onPress={() => pickId('library')} accessibilityRole="button" className={`flex-1 items-center rounded-xl border py-3 active:opacity-70 ${outline}`}>
              <Text className={`text-base font-medium ${optionText}`}>From gallery</Text>
            </Pressable>
          </View>
        )}
        <ErrorBox message={pickError} />
      </View>

      {rejection?.length ? (
        <View className="gap-1 rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3">
          <Text className={`text-sm font-semibold ${t.dark ? 'text-red-200' : 'text-brand-crimson dark:text-red-400'}`}>We could not verify you yet:</Text>
          {rejection.map((r) => (
            <Text key={r} className={`text-sm ${t.dark ? 'text-red-100' : 'text-brand-crimson dark:text-red-400'}`}>
              • {r}
            </Text>
          ))}
        </View>
      ) : (
        <ErrorBox message={verify.error ? authErrorMessage(verify.error) : null} />
      )}

      <PrimaryButton label="Check my identity" busyLabel="Checking" onPress={() => verify.mutate()} disabled={!selfie || !idPhoto} busy={verify.isPending} />
    </ScrollView>
  );
}
