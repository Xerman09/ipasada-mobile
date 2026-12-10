import { authErrorMessage, ErrorBox, passengerApi, type TownNotOpen } from '@itrike/shared';
import { useMutation } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

import { useTl } from '../i18n';
import { EmptyState, PillButton } from './account/AccountUI';

/**
 * Phase 35.1: shown on the fare sheet when the pickup is in a town that is being set up or
 * paused, in place of the server's error. Phase 35.2: "Tell me when it opens" puts the
 * passenger on the town's waiting list; they get a push and an SMS when it opens.
 */
export function TownComingSoon({ town }: { town: TownNotOpen }) {
  const tl = useTl();
  const paused = town.status === 'PAUSED';
  const [waiting, setWaiting] = useState(town.waiting);
  const join = useMutation({ mutationFn: () => passengerApi.waitForTown(town.name), onSuccess: () => setWaiting(true) });
  const leave = useMutation({ mutationFn: () => passengerApi.stopWaitingForTown(town.name), onSuccess: () => setWaiting(false) });
  const error = join.error ?? leave.error;

  return (
    <EmptyState
      icon={paused ? 'pause-circle-outline' : 'construct-outline'}
      title={paused ? tl('Paused in {town} for now', { town: town.name }) : tl('Coming soon to {town}', { town: town.name })}
      body={
        paused
          ? tl('Rides in {town} are stopped for a while. Please try again later.', { town: town.name })
          : tl('We are still getting the TODAs and drivers in {town} ready. You cannot book a ride here yet.', { town: town.name })
      }
    >
      {waiting ? (
        <View className="mt-7 w-full max-w-[360px] items-center gap-2 self-center">
          <View className="flex-row items-center gap-2" accessibilityRole="text">
            <Ionicons name="notifications-outline" size={18} className="text-primary" />
            <Text className="font-jakarta-semibold text-[15px] text-ink">{tl('We will text you when it opens')}</Text>
          </View>
          <Pressable onPress={() => leave.mutate()} disabled={leave.isPending} accessibilityRole="button" hitSlop={8}>
            <Text className="font-jakarta-semibold text-[13px] text-muted underline">{tl('Stop waiting')}</Text>
          </Pressable>
        </View>
      ) : (
        <PillButton
          label={join.isPending ? tl('Please wait…') : tl('Tell me when it opens')}
          onPress={() => join.mutate()}
          disabled={join.isPending}
          className="mt-7"
        />
      )}
      {error ? (
        <View className="mt-3 w-full">
          <ErrorBox message={authErrorMessage(error)} />
        </View>
      ) : null}

      {town.hotline_phone ? (
        <View className="mt-5 items-center">
          <Text className="font-jakarta text-[13px] text-muted">{tl('Questions? Call the {town} hotline', { town: town.name })}</Text>
          <Text
            accessibilityRole="link"
            onPress={() => void Linking.openURL(`tel:${town.hotline_phone!.replace(/[^0-9+]/g, '')}`).catch(() => undefined)}
            className="mt-1 font-jakarta-bold text-[16px] text-primary"
          >
            {town.hotline_phone}
          </Text>
        </View>
      ) : null}
    </EmptyState>
  );
}
