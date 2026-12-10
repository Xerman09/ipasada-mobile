import { ErrorBox, type PhotoSource, PrimaryButton } from '@itrike/shared';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Platform, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTl } from '../i18n';

/**
 * Gate 6 (Task 9.5): a live front-camera selfie taken at the terminal before joining the queue.
 * The backend compares it with the verified license photo; gallery photos are not offered.
 */
export function PreShiftSelfieModal({
  visible,
  terminalName,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  terminalName: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (selfie: PhotoSource) => void;
}) {
  const tl = useTl();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [selfie, setSelfie] = useState<PhotoSource | null>(null);

  const take = async () => {
    const photo = await camera.current?.takePictureAsync({ quality: 0.7 });
    if (photo) setSelfie({ uri: photo.uri, mimeType: photo.format === 'png' ? 'image/png' : 'image/jpeg' });
  };

  const close = () => {
    setSelfie(null);
    onClose();
  };

  // expo-camera on web always says canAskAgain, but a denied browser prompt does not come back.
  const blocked = !!permission && !permission.granted && (!permission.canAskAgain || (Platform.OS === 'web' && permission.status === 'denied'));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} presentationStyle="fullScreen">
      <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
        <View className="flex-row items-center justify-between px-5 py-3">
          <Text className="text-lg font-semibold text-ink" accessibilityRole="header">{tl('Pre-shift selfie')}</Text>
          <Pressable onPress={close} accessibilityRole="button" hitSlop={10}>
            <Text className="text-base font-semibold text-amber-700 dark:text-brand-amber">{tl('Cancel')}</Text>
          </Pressable>
        </View>

        <View className="flex-1 gap-4 px-5 pb-5">
          <Text className="text-sm text-ink-2">{tl('Take a selfie at {terminalName} to start your shift. It is matched with your license photo, so face the camera in good light without a cap or sunglasses.', { terminalName })}</Text>

          {/* Fixed height: a flexible box grows to the video's own size on web and pushes the buttons off screen. */}
          <View className="h-96 items-center justify-center overflow-hidden rounded-3xl bg-black">
            {selfie ? (
              <Image source={{ uri: selfie.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel={tl('Your selfie')} />
            ) : !permission ? (
              <ActivityIndicator color="#F59E0B" />
            ) : permission.granted ? (
              <CameraView ref={camera} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} facing="front" mirror onCameraReady={() => setReady(true)} />
            ) : (
              <View className="items-center gap-3 p-6">
                <Text className="text-center text-sm text-ink-2">
                  {!blocked
                    ? tl('iPasada Rider needs the camera for your pre-shift selfie.')
                    : Platform.OS === 'web'
                      ? tl('Camera access is blocked. Allow the camera for this site in your browser settings, then reload the page.')
                      : tl('Camera access is turned off for iPasada Rider. Turn it on in settings, then come back.')}
                </Text>
                {!blocked ? (
                  <PrimaryButton label={tl('Allow camera')} onPress={requestPermission} />
                ) : (
                  Platform.OS !== 'web' && <PrimaryButton label={tl('Open settings')} onPress={() => Linking.openSettings()} />
                )}
              </View>
            )}
          </View>

          <ErrorBox message={error} />

          {selfie ? (
            <View className="mt-auto gap-2">
              <PrimaryButton label={tl('Join the queue')} busyLabel={tl('Checking your selfie')} onPress={() => onConfirm(selfie)} busy={busy} />
              <Pressable onPress={() => setSelfie(null)} disabled={busy} accessibilityRole="button" className="items-center py-2">
                <Text className="text-sm font-semibold text-amber-700 dark:text-brand-amber">{tl('Retake selfie')}</Text>
              </Pressable>
            </View>
          ) : (
            <View className="mt-auto">
              <PrimaryButton label={tl('Take selfie')} onPress={take} disabled={!permission?.granted || !ready} />
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
