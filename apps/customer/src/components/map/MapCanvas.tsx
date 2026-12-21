import { Text, useTheme } from '@itrike/shared';
import { useNetInfo } from '@react-native-community/netinfo';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type ImageURISource, Platform, View } from 'react-native';
import MapView, { Circle, Marker, Polygon, UrlTile } from 'react-native-maps';

import { AREA_EDGE, AREA_FILL, AreaBanner } from './AreaBanner';
import { TILE_ATTRIBUTION, TILE_MAX_AGE_SECONDS, TILE_URL, tileCachePath } from './mapTiles';
import { fitKey, type MapArea, type MapCanvasProps } from './mapTypes';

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

/**
 * Phones: the native map (Google Maps on Android, Apple Maps on iOS). Phase 40.2: with a tile
 * server set (mapTiles), its tiles replace the base map and are kept on the phone, so the map
 * still draws without signal from the tiles seen before or the town saved in Settings.
 */
export function MapCanvas({ markers, circle, fit, onPress, accessibilityLabel, areas = [] }: MapCanvasProps) {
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
  const net = useNetInfo();
  const cachePath = useMemo(() => tileCachePath(), []);
  const offline = net.isConnected === false;
  const [picked, setPicked] = useState<MapArea | null>(null);

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={map}
        style={{ flex: 1 }}
        initialRegion={{ ...first, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
        onPress={onPress ? (e) => onPress(e.nativeEvent.coordinate) : undefined}
        accessibilityLabel={accessibilityLabel}
        userInterfaceStyle={scheme}
        customMapStyle={Platform.OS === 'android' && isDark && !TILE_URL ? NIGHT : undefined}
        mapType={TILE_URL && Platform.OS === 'android' ? 'none' : 'standard'}
      >
        {TILE_URL && (
          <UrlTile
            urlTemplate={TILE_URL}
            tileCachePath={cachePath}
            tileCacheMaxAge={TILE_MAX_AGE_SECONDS}
            offlineMode={offline}
            maximumZ={19}
            shouldReplaceMapContent
          />
        )}
        {areas.map((a) => (
          <Polygon key={a.key} coordinates={a.points} fillColor={AREA_FILL} strokeColor={AREA_EDGE} strokeWidth={2} tappable onPress={() => setPicked(a)} />
        ))}
        {circle && <Circle center={circle.center} radius={circle.radius} strokeColor="rgba(2,132,199,0.6)" fillColor="rgba(2,132,199,0.15)" />}
        {markers.map((m) =>
          m.image ? (
            // Its own key: a pin does not turn into a picture (or back) in place.
            <Marker key={`${m.key}-image`} coordinate={m.point} title={m.label} image={m.image as ImageURISource} anchor={{ x: 0.5, y: 0.5 }} />
          ) : (
            <Marker key={m.key} coordinate={m.point} title={m.label} pinColor={m.color} />
          ),
        )}
      </MapView>
      {picked && <AreaBanner area={picked} onClose={() => setPicked(null)} />}
      {TILE_URL && TILE_ATTRIBUTION && (
        <View pointerEvents="none" style={{ position: 'absolute', right: 4, bottom: 4, backgroundColor: 'rgba(255,255,255,0.75)', paddingHorizontal: 4, borderRadius: 3 }}>
          <Text style={{ fontSize: 10, color: '#334155' }}>{TILE_ATTRIBUTION}</Text>
        </View>
      )}
    </View>
  );
}
