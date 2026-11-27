import { useEffect, useRef } from 'react';
import MapView, { Circle, Marker } from 'react-native-maps';

import { fitKey, type MapCanvasProps } from './mapTypes';

/** Phones: the native map (Google Maps on Android, Apple Maps on iOS). */
export function MapCanvas({ markers, circle, fit, onPress, accessibilityLabel }: MapCanvasProps) {
  const map = useRef<MapView>(null);
  const key = fitKey(fit);
  const latest = useRef(fit);
  useEffect(() => {
    latest.current = fit;
  });

  useEffect(() => {
    const points = latest.current;
    if (points.length > 1) {
      map.current?.fitToCoordinates(points, { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true });
    } else if (points.length === 1) {
      map.current?.animateToRegion({ ...points[0], latitudeDelta: 0.012, longitudeDelta: 0.012 });
    }
  }, [key]);

  const first = fit[0] ?? markers[0]?.point ?? { latitude: 14.0697, longitude: 121.3253 };

  return (
    <MapView
      ref={map}
      style={{ flex: 1 }}
      initialRegion={{ ...first, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
      onPress={onPress ? (e) => onPress(e.nativeEvent.coordinate) : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      {circle && <Circle center={circle.center} radius={circle.radius} strokeColor="rgba(2,132,199,0.6)" fillColor="rgba(2,132,199,0.15)" />}
      {markers.map((m) => (
        <Marker key={m.key} coordinate={m.point} title={m.label} pinColor={m.color} />
      ))}
    </MapView>
  );
}
