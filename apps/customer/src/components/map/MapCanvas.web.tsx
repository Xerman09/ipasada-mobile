import type { LatLng } from '@itrike/shared';
import { type ComponentRef, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Text, useTheme } from '@itrike/shared';

import { AREA_EDGE, AREA_FILL, AreaBanner } from './AreaBanner';
import { fitKey, type MapArea, type MapCanvasProps } from './mapTypes';
import { useTl } from '../../i18n';

/**
 * Browser build: react-native-maps has no web map, so this draws OpenStreetMap tiles
 * (Web Mercator, 256 px) with the same pins, circle and tap handling as the phone map.
 */
const TILE = 256;
const MIN_ZOOM = 12;
const MAX_ZOOM = 18;
const DEFAULT_ZOOM = 16;

function toWorld(p: LatLng, zoom: number) {
  const scale = TILE * 2 ** zoom;
  const sin = Math.sin((p.latitude * Math.PI) / 180);
  return {
    x: ((p.longitude + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function fromWorld(x: number, y: number, zoom: number): LatLng {
  const scale = TILE * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  return { latitude: (180 / Math.PI) * Math.atan(Math.sinh(n)), longitude: (x / scale) * 360 - 180 };
}

/** Meters per pixel at this latitude and zoom. */
function metersPerPixel(latitude: number, zoom: number) {
  return (156543.03392 * Math.cos((latitude * Math.PI) / 180)) / 2 ** zoom;
}

/** The largest zoom that keeps every point inside the box, with a margin. */
function fitZoom(points: LatLng[], width: number, height: number) {
  if (points.length < 2) return DEFAULT_ZOOM;
  for (let z = MAX_ZOOM - 1; z > MIN_ZOOM; z--) {
    const xs = points.map((p) => toWorld(p, z).x);
    const ys = points.map((p) => toWorld(p, z).y);
    if (Math.max(...xs) - Math.min(...xs) < width * 0.75 && Math.max(...ys) - Math.min(...ys) < height * 0.75) return z;
  }
  return MIN_ZOOM;
}

const DARK_TILES = 'invert(1) hue-rotate(180deg) brightness(0.92) contrast(0.88) saturate(0.55)';

function Pin({ x, y, color, label }: { x: number; y: number; color: string; label: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - 14, top: y - 34, alignItems: 'center' }} accessibilityLabel={label}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color, borderWidth: 3, borderColor: '#fff' }} />
      <View style={{ width: 3, height: 8, backgroundColor: color }} />
    </View>
  );
}

export function MapCanvas({ markers, circle, fit, onPress, accessibilityLabel, areas = [] }: MapCanvasProps) {
  const tl = useTl();
  const { isDark } = useTheme();
  const tapLayer = useRef<ComponentRef<typeof Pressable>>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [picked, setPicked] = useState<MapArea | null>(null);
  // The +/- buttons override the automatic zoom until the points to fit move.
  const key = fitKey(fit);
  const [manual, setManual] = useState<{ zoom: number; key: string } | null>(null);

  const autoZoom = size.width ? fitZoom(fit, size.width, size.height) : DEFAULT_ZOOM;
  const zoom = manual && manual.key === key ? manual.zoom : autoZoom;
  const setZoom = (next: (z: number) => number) => setManual({ zoom: next(zoom), key });

  const lats = fit.map((p) => p.latitude);
  const lngs = fit.map((p) => p.longitude);
  const centerPoint = fit.length
    ? { latitude: (Math.min(...lats) + Math.max(...lats)) / 2, longitude: (Math.min(...lngs) + Math.max(...lngs)) / 2 }
    : (markers[0]?.point ?? { latitude: 14.0697, longitude: 121.3253 });
  const center = toWorld(centerPoint, zoom);
  const left = center.x - size.width / 2;
  const top = center.y - size.height / 2;
  const screen = (p: LatLng) => {
    const w = toWorld(p, zoom);
    return { x: w.x - left, y: w.y - top };
  };

  const tiles: { key: string; uri: string; x: number; y: number }[] = [];
  if (size.width) {
    const count = 2 ** zoom;
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + size.width) / TILE); tx++) {
      for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + size.height) / TILE); ty++) {
        if (ty < 0 || ty >= count) continue;
        const wrapped = ((tx % count) + count) % count;
        tiles.push({ key: `${zoom}/${tx}/${ty}`, uri: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${ty}.png`, x: tx * TILE - left, y: ty * TILE - top });
      }
    }
  }

  const ring = circle ? { at: screen(circle.center), r: Math.max(6, circle.radius / metersPerPixel(circle.center.latitude, zoom)) } : null;

  return (
    <View className="flex-1 overflow-hidden bg-line" onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {/* Dark mode: the same tile filter as the web portal's maps (light streets become dark). */}
      <View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }, isDark ? ({ filter: DARK_TILES } as object) : null]}>
        {tiles.map((t) => (
          <Image key={t.key} source={{ uri: t.uri }} style={{ position: 'absolute', left: t.x, top: t.y, width: TILE, height: TILE }} pointerEvents="none" />
        ))}
      </View>

      {ring && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: ring.at.x - ring.r,
            top: ring.at.y - ring.r,
            width: ring.r * 2,
            height: ring.r * 2,
            borderRadius: ring.r,
            backgroundColor: 'rgba(2,132,199,0.15)',
            borderWidth: 1.5,
            borderColor: 'rgba(2,132,199,0.6)',
          }}
        />
      )}
      {markers.map((m) => {
        const at = screen(m.point);
        return m.image ? (
          <Image key={m.key} source={m.image} accessibilityLabel={m.label} style={{ position: 'absolute', left: at.x - 22, top: at.y - 22, width: 44, height: 44 }} />
        ) : (
          <Pin key={m.key} x={at.x} y={at.y} color={m.color} label={m.label} />
        );
      })}

      {/* Tap layer: converts the tap position back to a coordinate. */}
      <Pressable
        ref={tapLayer}
        accessibilityLabel={accessibilityLabel}
        disabled={!onPress}
        style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, cursor: onPress ? 'pointer' : 'default' } as object}
        onPress={(e) => {
          // React Native Web's press event has page coordinates but no locationX/Y.
          const rect = (tapLayer.current as unknown as HTMLElement | null)?.getBoundingClientRect();
          const { pageX, pageY } = e.nativeEvent;
          if (!onPress || !rect || !Number.isFinite(pageX) || !Number.isFinite(pageY)) return;
          onPress(fromWorld(left + pageX - window.scrollX - rect.left, top + pageY - window.scrollY - rect.top, zoom));
        }}
      />

      {/* Phase 36.1: no-stop areas above the tap layer; only the shapes take taps. */}
      {size.width > 0 && areas.length > 0 && (
        <svg width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
          {areas.map((a) => (
            <polygon
              key={a.key}
              points={a.points
                .map(screen)
                .map((at) => `${at.x},${at.y}`)
                .join(' ')}
              fill={AREA_FILL}
              stroke={AREA_EDGE}
              strokeWidth={2}
              style={{ pointerEvents: 'visiblePainted', cursor: 'pointer' }}
              onClick={() => setPicked(a)}
            >
              <title>{a.name}</title>
            </polygon>
          ))}
        </svg>
      )}
      {picked && <AreaBanner area={picked} onClose={() => setPicked(null)} />}

      <View className="absolute right-3 top-3 overflow-hidden rounded-xl border border-line-strong bg-surface">
        <Pressable accessibilityRole="button" accessibilityLabel={tl('Zoom in')} onPress={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))} className="h-10 w-10 items-center justify-center active:bg-surface-3">
          <Text className="text-xl text-ink">+</Text>
        </Pressable>
        <View className="h-px bg-line" />
        <Pressable accessibilityRole="button" accessibilityLabel={tl('Zoom out')} onPress={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))} className="h-10 w-10 items-center justify-center active:bg-surface-3">
          <Text className="text-xl text-ink">−</Text>
        </Pressable>
      </View>

      <Text pointerEvents="none" className="absolute bottom-1 right-2 rounded bg-surface/80 px-1 text-[10px] text-ink-3">
        © OpenStreetMap contributors
      </Text>
    </View>
  );
}
