import { authErrorMessage, type LatLng, safetyApi, type SosResult, SosSlider } from '@itrike/shared';
import { useMutation } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';
import { useTl } from '../i18n';

/** Best available position: the phone's last GPS fix, a fresh one if quick, else the given fallback. */
async function whereAmI(fallback: LatLng | null): Promise<LatLng> {
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 });
    if (last) return last.coords;
    const fresh = await Promise.race([Location.getCurrentPositionAsync({}), new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
    if (fresh) return fresh.coords;
  } catch {
    // No permission or no fix: use the fallback.
  }
  if (fallback) return fallback;
  throw new Error('Your location is not available. Call 911 now.');
}

/**
 * The driver's SOS on the trip screen (POST /trips/{trip}/sos): alerts the iPasada command
 * center with the driver's location and texts their emergency contacts the trip's live link.
 * Slide to send, so a pocket can't trigger it.
 */
export function DriverSosCard({ tripId, fallback }: { tripId: string; fallback: LatLng | null }) {
  const tl = useTl();
  const [result, setResult] = useState<SosResult | null>(null);
  const sos = useMutation({
    mutationFn: async () => safetyApi.tripSos(tripId, await whereAmI(fallback)),
    onSuccess: setResult,
  });

  return (
    <View className="gap-2 rounded-2xl border border-ink/10 bg-surface p-4">
      <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{tl('Emergency')}</Text>
      {result ? (
        <View className="gap-2" accessibilityRole="alert">
          <Text className="text-base font-semibold text-red-600 dark:text-red-300">{tl('SOS sent')}</Text>
          <Text className="text-sm text-ink-2">{result.message}</Text>
          <Pressable onPress={() => Linking.openURL('tel:911')} accessibilityRole="button" className="items-center rounded-xl bg-brand-crimson py-3 active:opacity-80">
            <Text className="text-base font-semibold text-white">{tl('Call 911')}</Text>
          </Pressable>
          <Pressable onPress={() => sos.mutate()} accessibilityRole="button" className="items-center py-1">
            <Text className="text-sm font-semibold text-red-600 dark:text-red-300">{sos.isPending ? tl('Sending…') : tl('Send my location again')}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <SosSlider onTrigger={() => sos.mutate()} busy={sos.isPending} hint={tl('Sends your location to the iPasada command center and texts your emergency contacts.')} />
          <Text className="text-center text-xs text-muted">{tl('Alerts the iPasada command center with your location and texts your emergency contacts.')}</Text>
        </>
      )}
      {sos.error && <Text className="text-sm text-red-600 dark:text-red-300">{sos.error instanceof Error && !('isAxiosError' in sos.error) ? sos.error.message : authErrorMessage(sos.error)}</Text>}
    </View>
  );
}
