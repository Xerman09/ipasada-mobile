import type { RoadRestriction } from '@itrike/shared';
import { useRef } from 'react';
import MapView, { Polygon } from 'react-native-maps';

const FILL = 'rgba(220,38,38,0.22)';
const EDGE = 'rgba(220,38,38,0.85)';
const PICKED = 'rgba(220,38,38,0.45)';

/**
 * Phase 36.1: the town's roads where tricycles may not stop, in red, with where the driver is.
 * Tapping one picks it, so the screen can show why it is closed.
 */
export function NoStopMap({ roads, picked, onPick }: { roads: RoadRestriction[]; picked: string | null; onPick: (id: string) => void }) {
  const map = useRef<MapView>(null);
  const corners = roads.flatMap((r) => r.points.map(([latitude, longitude]) => ({ latitude, longitude })));
  const first = corners[0] ?? { latitude: 14.0697, longitude: 121.3253 };

  return (
    <MapView
      ref={map}
      style={{ flex: 1 }}
      initialRegion={{ ...first, latitudeDelta: 0.03, longitudeDelta: 0.03 }}
      showsUserLocation
      onMapReady={() => {
        if (corners.length > 1) map.current?.fitToCoordinates(corners, { edgePadding: { top: 40, right: 40, bottom: 40, left: 40 }, animated: false });
      }}
    >
      {roads.map((r) => (
        <Polygon
          key={r.id}
          coordinates={r.points.map(([latitude, longitude]) => ({ latitude, longitude }))}
          fillColor={r.id === picked ? PICKED : FILL}
          strokeColor={EDGE}
          strokeWidth={2}
          tappable
          onPress={() => onPick(r.id)}
        />
      ))}
    </MapView>
  );
}
