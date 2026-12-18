import { type RoadRestriction, Text, useMyTown } from '@itrike/shared';
import { useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';

import { Empty, Page, Row, Section, shortDate } from '../../components/account/RiderUI';
import { NoStopMap } from '../../components/NoStopMap';
import { useTl } from '../../i18n';

/**
 * Phase 36.1: the roads in the driver's town where tricycles may not pick up or drop off, on a map
 * and as a list with the reason. The passenger app refuses pins inside them, so drivers know why.
 */
export function NoStopRoadsScreen() {
  const tl = useTl();
  const town = useMyTown();
  const [picked, setPicked] = useState<string | null>(null);
  const roads = town.data?.restrictions ?? [];
  const chosen = roads.find((r) => r.id === picked);

  if (town.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" accessibilityLabel={tl('Loading')} />
      </View>
    );
  }

  const detail = (r: RoadRestriction) =>
    [r.reason, r.until ? tl('Until {date}', { date: shortDate(r.until) }) : null].filter(Boolean).join(' · ') || null;

  return (
    <Page>
      {roads.length === 0 ? (
        <Empty icon="checkmark-circle-outline" title={tl('No closed roads')} body={tl('Your town has no roads where tricycles may not stop right now.')} />
      ) : (
        <>
          {Platform.OS !== 'web' && (
            <View className="overflow-hidden rounded-2xl border border-ink/10" style={{ height: 300 }}>
              <NoStopMap roads={roads} picked={picked} onPick={setPicked} />
            </View>
          )}
          {chosen && (
            <View className="rounded-2xl p-4" style={{ backgroundColor: 'rgba(220,38,38,0.12)' }}>
              <Text className="font-jakarta-bold text-[15px] text-ink">{chosen.name}</Text>
              <Text className="mt-1 font-jakarta text-[14px] leading-5 text-ink-2">{detail(chosen) ?? tl('Tricycles may not pick up or drop off here.')}</Text>
            </View>
          )}
          <Section title={town.data?.name} footer={tl('Passengers cannot set a pickup or drop-off inside these. Tap one on the map to see why.')}>
            {roads.map((r, i) => (
              <Row key={r.id} icon="remove-circle-outline" title={r.name} subtitle={detail(r)} onPress={() => setPicked(r.id)} last={i === roads.length - 1} />
            ))}
          </Section>
        </>
      )}
    </Page>
  );
}
