import { authErrorMessage, ErrorBox, type LatLng, passengerApi, PrimaryButton, qrHashFrom, type QrResolution, useTheme } from '@itrike/shared';
import { useMutation } from '@tanstack/react-query';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Platform, Pressable, TextInput, View } from 'react-native';
import { Text } from '@itrike/shared';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTl } from '../i18n';

export interface ScannedDestination {
  point: LatLng;
  name: string;
  todaName: string | null;
}

/**
 * Scans a TODA destination poster (Task 5.2). The QR holds a link ending in /qr/{hash}; the
 * API turns it into the landmark's name and coordinates. Terminal check-in posters are for
 * drivers, so they are explained instead of used.
 */
export function DestinationQRScannerModal({ visible, from, onClose, onPick }: { visible: boolean; from: LatLng; onClose: () => void; onPick: (d: ScannedDestination) => void }) {
  const tl = useTl();
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [pasted, setPasted] = useState('');
  const [notOurs, setNotOurs] = useState(false);
  const handled = useRef<string | null>(null);

  const resolve = useMutation({
    mutationFn: (hash: string) => passengerApi.resolveQr(hash, from),
    onSettled: () => {
      handled.current = null;
    },
  });
  const result: QrResolution | undefined = resolve.data;

  const lookUp = (text: string) => {
    const hash = qrHashFrom(text);
    setNotOurs(!hash);
    if (!hash || handled.current === hash || resolve.isPending) return;
    handled.current = hash;
    resolve.mutate(hash);
  };

  const close = () => {
    resolve.reset();
    setPasted('');
    setNotOurs(false);
    onClose();
  };

  const cameraBlocked = !!permission && !permission.granted && (!permission.canAskAgain || (Platform.OS === 'web' && permission.status === 'denied'));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} presentationStyle="pageSheet">
      <SafeAreaView className="flex-1 bg-canvas" edges={['top', 'bottom']}>
        <View className="flex-row items-center justify-between px-5 py-3">
          <Text className="text-lg font-semibold text-ink" accessibilityRole="header">{tl('Scan a destination poster')}</Text>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={tl('Close scanner')} hitSlop={10}>
            <Text className="text-base font-semibold text-primary">{tl('Close')}</Text>
          </Pressable>
        </View>

        <View className="flex-1 gap-4 px-5 pb-5">
          {result ? (
            result.qr_type === 'TERMINAL_CHECKIN' ? (
              <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
                <Text className="text-base font-semibold text-ink">{tl('This is a driver check-in code')}</Text>
                <Text className="text-sm text-ink-3">{tl('Terminal posters are for tricycle drivers joining the queue. Look for the destination poster of the place you want to go.')}</Text>
                <PrimaryButton tone="emerald" label={tl('Scan another poster')} onPress={() => resolve.reset()} />
              </View>
            ) : (
              <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
                <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{tl('Destination')}</Text>
                <Text className="text-xl font-semibold text-ink">{result.landmark_name}</Text>
                {result.toda && <Text className="text-sm text-ink-3">{tl('Poster from {name}', { name: result.toda.name })}</Text>}
                <PrimaryButton tone="emerald"
                  label={tl('Set as my drop-off')}
                  onPress={() => {
                    onPick({ point: result.destination, name: result.landmark_name, todaName: result.toda?.name ?? null });
                    close();
                  }}
                />
                <Pressable onPress={() => resolve.reset()} accessibilityRole="button" className="items-center py-2">
                  <Text className="text-sm font-semibold text-primary">{tl('Scan a different poster')}</Text>
                </Pressable>
              </View>
            )
          ) : (
            <>
              <View className="h-72 items-center justify-center overflow-hidden rounded-2xl bg-black">
                {!permission ? (
                  <ActivityIndicator color={colors.primary} />
                ) : permission.granted ? (
                  <CameraView
                    style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
                    facing="back"
                    barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                    onBarcodeScanned={(scan) => lookUp(scan.data)}
                  />
                ) : (
                  <View className="items-center gap-3 p-5">
                    <Text className="text-center text-sm text-slate-200">
                      {cameraBlocked
                        ? Platform.OS === 'web'
                          ? tl('Camera access is blocked. Allow it for this site in your browser settings, or paste the poster link below.')
                          : tl('Camera access is turned off for iPasada. Turn it on in settings, or paste the poster link below.')
                        : tl('Point your camera at the QR code on a TODA destination poster.')}
                    </Text>
                    {!cameraBlocked ? (
                      <PrimaryButton tone="emerald" label={tl('Allow camera')} onPress={requestPermission} />
                    ) : (
                      Platform.OS !== 'web' && <PrimaryButton tone="emerald" label={tl('Open settings')} onPress={() => Linking.openSettings()} />
                    )}
                  </View>
                )}
                {resolve.isPending && (
                  <View className="absolute inset-0 items-center justify-center bg-black/50">
                    <ActivityIndicator color={colors.primary} size="large" accessibilityLabel={tl('Looking up the poster')} />
                  </View>
                )}
              </View>

              <ErrorBox message={notOurs ? tl('That is not an iPasada poster code.') : resolve.error ? authErrorMessage(resolve.error) : null} />

              <View className="gap-2">
                <Text className="text-sm font-medium text-ink">{tl('No camera? Paste the poster link')}</Text>
                <View className="flex-row gap-2">
                  <TextInput
                    value={pasted}
                    onChangeText={setPasted}
                    placeholder="https://…/qr/…"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityLabel={tl('Poster link')}
                    onSubmitEditing={() => lookUp(pasted)}
                    className="flex-1 rounded-xl border border-line-strong bg-surface px-4 py-3 text-base text-ink"
                  />
                  <Pressable
                    onPress={() => lookUp(pasted)}
                    disabled={!pasted.trim()}
                    accessibilityRole="button"
                    className={`justify-center rounded-xl px-4 ${pasted.trim() ? 'bg-primary' : 'bg-line-strong'}`}
                  >
                    <Text className={`text-base font-semibold ${pasted.trim() ? 'text-on-primary' : 'text-faint'}`}>{tl('Look up')}</Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
