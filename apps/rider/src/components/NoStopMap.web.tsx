import type { RoadRestriction } from '@itrike/shared';

/** Browser build: react-native-maps has no web map, so the screen shows only the list. */
export function NoStopMap(_props: { roads: RoadRestriction[]; picked: string | null; onPick: (id: string) => void }) {
  return null;
}
