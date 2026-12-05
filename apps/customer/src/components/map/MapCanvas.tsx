import { useTheme } from '@itrike/shared';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';

import { fitKey, type MapCanvasProps } from './mapTypes';

/** Google Maps (Android) has no dark mode switch of its own, so dark mode passes a night style. */
const NIGHT = [
  { elementType: 'geometry', stylers: [{ color: '#1B2A42' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#B6C2D3' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0A1322' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#142136' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#173A33' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#314664' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#23344E' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#4A5F80' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#23344E' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0E2A44' }] },
];

/** Phones: the native map (Google Maps on Android, Apple Maps on iOS). */
export function MapCanvas({ markers, circle, fit, onPress, accessibilityLabel }: MapCanvasProps) {
  const map = useRef<MapView>(null);
  const { scheme, isDark } = useTheme();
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
      userInterfaceStyle={scheme}
      customMapStyle={Platform.OS === 'android' && isDark ? NIGHT : undefined}
    >
      {circle && <Circle center={circle.center} radius={circle.radius} strokeColor="rgba(2,132,199,0.6)" fillColor="rgba(2,132,199,0.15)" />}
      {markers.map((m) => (
        <Marker key={m.key} coordinate={m.point} title={m.label} pinColor={m.color} />
      ))}
    </MapView>
  );
}
