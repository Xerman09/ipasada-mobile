import { authErrorMessage, driverApi , Text } from '@itrike/shared';
import NetInfo from '@react-native-community/netinfo';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { mmss, useNow } from '../hooks/useNow';
import { useTl } from '../i18n';

const PENALTY = 25;

/**
 * Task 9.6: after 5 minutes at the pickup (Task 6.4), the driver can mark the passenger as a
 * no-show. The server checks the wait and that the driver is within 50 m of the pickup,
 * charges the passenger ₱25 and, if the trip is now empty, gives the driver #1 in the queue.
 * Needs a connection: the check uses the driver's live position and the server's clock.
 */
export function NoShowButton({
  bookingId,
  passengerName,
  waitEndsAt,
  onDone,
}: {
  bookingId: string;
  passengerName: string;
  /** From the server's arrival record; null while the "arrived" step is still waiting to sync. */
  waitEndsAt: string | null;
  onDone: (message: string) => void;
}) {
  const tl = useTl();
  const [confirming, setConfirming] = useState(false);
  const queryClient = useQueryClient();
  const endsAt = waitEndsAt ? Date.parse(waitEndsAt) : null;
  const now = useNow(endsAt !== null && !confirming);
  const left = endsAt === null ? null : endsAt - now;
  const open = left !== null && left <= 0;

  const mark = useMutation({
    mutationFn: async () => {
      const net = await NetInfo.fetch();
      if (net.isConnected === false) throw new Error('OFFLINE');
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') throw new Error('NO_LOCATION');
      const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      return driverApi.noShow(bookingId, { latitude: fix.coords.latitude, longitude: fix.coords.longitude, is_mock_gps: fix.mocked === true });
    },
    onSuccess: (res) => {
      setConfirming(false);
      // The trip may be over and the driver back at #1 in the queue.
      queryClient.invalidateQueries({ queryKey: ['current-trip'] });
      queryClient.invalidateQueries({ queryKey: ['queue-status'] });
      onDone(res.message);
    },
  });

  const errorText = (e: unknown) =>
    e instanceof Error && e.message === 'OFFLINE'
      ? 'You need a connection to mark a no-show. Keep waiting, or try again when you have signal.'
      : e instanceof Error && e.message === 'NO_LOCATION'
        ? 'Turn on location. The app checks that you are at the pickup point.'
        : authErrorMessage(e);

  if (confirming) {
    return (
      <View className="gap-2 rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3" accessibilityRole="alert">
        <Text className="text-sm text-ink">{tl('Mark {passengerName} as a no-show? They pay a ₱{PENALTY} penalty. Only do this if you are at the pickup point and they have not come.', { passengerName, PENALTY })}</Text>
        {mark.error && <Text className="text-sm text-red-700 dark:text-red-200">{errorText(mark.error)}</Text>}
        <View className="flex-row gap-2">
          <Pressable onPress={() => mark.mutate()} disabled={mark.isPending} accessibilityRole="button" className="flex-1 items-center rounded-xl bg-brand-crimson py-3">
            <Text className="text-sm font-semibold text-white">{mark.isPending ? tl('Checking…') : tl('Mark no-show')}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              mark.reset();
              setConfirming(false);
            }}
            disabled={mark.isPending}
            accessibilityRole="button"
            className="flex-1 items-center rounded-xl border border-ink/20 py-3"
          >
            <Text className="text-sm font-semibold text-ink">{tl('Keep waiting')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => setConfirming(true)}
      disabled={!open}
      accessibilityRole="button"
      accessibilityState={{ disabled: !open }}
      accessibilityLabel={open ? tl('{passengerName} did not show up', { passengerName }) : tl('No-show, available after the 5-minute wait')}
      className={`items-center rounded-xl border py-3 ${open ? 'border-brand-crimson/60' : 'border-ink/10'}`}
    >
      <Text className={`text-sm font-semibold ${open ? 'text-red-700 dark:text-red-200' : 'text-faint'}`}>
        {left === null ? tl('No-show opens 5 min after your arrival is sent') : open ? tl('{passengerName} didn\'t show up', { passengerName }) : tl('No-show available in {left}', { left: mmss(left) })}
      </Text>
    </Pressable>
  );
}
