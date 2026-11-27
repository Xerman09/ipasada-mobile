import { authErrorMessage, ErrorBox, onboardingApi, type PhotoSource, PrimaryButton, TextLink } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';

function fromPicker(asset: ImagePicker.ImagePickerAsset): PhotoSource {
  return { uri: asset.uri, name: asset.fileName ?? undefined, mimeType: asset.mimeType ?? undefined, file: asset.file };
}

/**
 * Step 2: a live selfie with the front camera and a photo of the LTO license, checked by
 * the eKYC service (liveness of 95% or more, face matches the license photo).
 */
export function LivenessCameraScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [selfie, setSelfie] = useState<PhotoSource | null>(null);
  const [license, setLicense] = useState<PhotoSource | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);

  const status = useQuery({ queryKey: ['kyc'], queryFn: onboardingApi.kycStatus });

  const verify = useMutation({
    mutationFn: () => onboardingApi.verifyIdentity(selfie!, license!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kyc'] });
      queryClient.invalidateQueries({ queryKey: ['onboarding'] });
      router.back();
    },
    onError: () => setSelfie(null), // a failed check needs a fresh live selfie
  });

  const rejection = isAxiosError(verify.error) ? (verify.error.response?.data as { reasons?: string[] } | undefined)?.reasons : undefined;

  const takeSelfie = async () => {
    const photo = await camera.current?.takePictureAsync({ quality: 0.7 });
    if (photo) setSelfie({ uri: photo.uri, mimeType: photo.format === 'png' ? 'image/png' : 'image/jpeg' });
  };

  const pickLicense = async (source: 'camera' | 'library') => {
    setPickError(null);
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) setLicense(fromPicker(result.assets[0]));
    } catch {
      setPickError('Could not open the camera. Choose a photo from your gallery instead.');
    }
  };

  if (status.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-navy">
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }

  if (status.data?.status === 'VERIFIED') {
    return (
      <View className="flex-1 gap-4 bg-brand-navy p-5">
        <View className="rounded-2xl border border-brand-emerald/40 bg-brand-emerald/10 p-4">
          <Text className="text-lg font-semibold text-white">Identity verified</Text>
          <Text className="mt-1 text-sm text-slate-300">Your selfie check passed ({status.data.liveness_score?.toFixed(1)}% liveness).</Text>
        </View>
        <PrimaryButton label="Back to my application" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-brand-navy" contentContainerClassName="gap-5 p-5">
      <View className="gap-2">
        <Text className="text-base font-semibold text-white">1. Take a live selfie</Text>
        <Text className="text-sm text-slate-300">Face the camera in good light, without a cap or sunglasses.</Text>
        {selfie ? (
          <View className="items-center gap-2">
            <Image source={{ uri: selfie.uri }} className="h-64 w-48 rounded-2xl" accessibilityLabel="Your selfie" />
            <TextLink label="Retake selfie" onPress={() => setSelfie(null)} />
          </View>
        ) : !permission ? (
          <ActivityIndicator color="#F59E0B" />
        ) : !permission.granted ? (
          <View className="gap-3 rounded-2xl border border-white/10 bg-brand-slate p-4">
            <Text className="text-sm text-slate-300">iTrike needs the camera for a live selfie. Photos from your gallery are not accepted for this step.</Text>
            {/* expo-camera on web always says canAskAgain, but a denied browser prompt does not come back. */}
            {permission.canAskAgain && !(Platform.OS === 'web' && permission.status === 'denied') ? (
              <PrimaryButton label="Allow camera" onPress={requestPermission} />
            ) : Platform.OS === 'web' ? (
              <ErrorBox message="Camera access is blocked. Allow the camera for this site in your browser settings, then reload the page." />
            ) : (
              <>
                <ErrorBox message="Camera access is turned off for iTrike Rider. Turn it on in your phone settings, then come back." />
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
        <Text className="text-base font-semibold text-white">2. Photo of your driver’s license</Text>
        <Text className="text-sm text-slate-300">The front of the card, flat, with all corners showing and no glare.</Text>
        {license ? (
          <View className="items-center gap-2">
            <Image source={{ uri: license.uri }} className="h-40 w-64 rounded-xl" resizeMode="contain" accessibilityLabel="Your license photo" />
            <TextLink label="Choose another photo" onPress={() => setLicense(null)} />
          </View>
        ) : (
          <View className="flex-row gap-3">
            <Pressable onPress={() => pickLicense('camera')} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-white/20 py-3 active:opacity-70">
              <Text className="text-base font-medium text-white">Take photo</Text>
            </Pressable>
            <Pressable onPress={() => pickLicense('library')} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-white/20 py-3 active:opacity-70">
              <Text className="text-base font-medium text-white">From gallery</Text>
            </Pressable>
          </View>
        )}
        <ErrorBox message={pickError} />
      </View>

      {rejection?.length ? (
        <View className="gap-1 rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3">
          <Text className="text-sm font-semibold text-red-200">We could not verify you yet:</Text>
          {rejection.map((r) => (
            <Text key={r} className="text-sm text-red-100">
              • {r}
            </Text>
          ))}
        </View>
      ) : (
        <ErrorBox message={verify.error ? authErrorMessage(verify.error) : null} />
      )}

      <PrimaryButton label="Check my identity" busyLabel="Checking" onPress={() => verify.mutate()} disabled={!selfie || !license} busy={verify.isPending} />
    </ScrollView>
  );
}
