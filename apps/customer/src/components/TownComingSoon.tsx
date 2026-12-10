import { type TownNotOpen } from '@itrike/shared';
import { Linking, View } from 'react-native';
import { Text } from '@itrike/shared';

import { useTl } from '../i18n';
import { EmptyState } from './account/AccountUI';

/**
 * Phase 35.1: shown on the fare sheet when the pickup is in a town that is being set up or
 * paused, in place of the server's error.
 */
export function TownComingSoon({ town }: { town: TownNotOpen }) {
  const tl = useTl();
  const paused = town.status === 'PAUSED';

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
