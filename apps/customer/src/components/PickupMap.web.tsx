import type { LatLng } from '@itrike/shared';
import { type ComponentRef, useRef, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import type { PickupMapProps } from './pickupMapTypes';

/**
 * Browser build: react-native-maps has no web map, so this draws OpenStreetMap tiles
 * (Web Mercator, 256 px) with the same pins, accuracy circle and tap-to-pick drop-off.
 */
const TILE = 256;
const MIN_ZOOM = 12;
const MAX_ZOOM = 18;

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

/** The largest zoom that keeps both points inside the box, with a margin. */
function fitZoom(a: LatLng, b: LatLng, width: number, height: number) {
  for (let z = MAX_ZOOM - 1; z > MIN_ZOOM; z--) {
    const pa = toWorld(a, z);
    const pb = toWorld(b, z);
    if (Math.abs(pa.x - pb.x) < width * 0.75 && Math.abs(pa.y - pb.y) < height * 0.75) return z;
  }
  return MIN_ZOOM;
}

function Pin({ x, y, color, label }: { x: number; y: number; color: string; label: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - 14, top: y - 34, alignItems: 'center' }} accessibilityLabel={label}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color, borderWidth: 3, borderColor: '#fff' }} />
      <View style={{ width: 3, height: 8, backgroundColor: color }} />
    </View>
  );
}

export function PickupMap({ fix, dropoff, onSelectDropoff }: PickupMapProps) {
  const tapLayer = useRef<ComponentRef<typeof Pressable>>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  // The +/- buttons override the automatic zoom until another drop-off is chosen.
  const [manual, setManual] = useState<{ zoom: number; dropoff: LatLng | null } | null>(null);

  // Automatic zoom keeps both pins in view once a drop-off is chosen.
  const autoZoom = dropoff && size.width ? fitZoom(fix, dropoff, size.width, size.height) : 16;
  const zoom = manual && manual.dropoff === dropoff ? manual.zoom : autoZoom;
  const setZoom = (next: (z: number) => number) => setManual({ zoom: next(zoom), dropoff });

  const centerPoint = dropoff ? { latitude: (fix.latitude + dropoff.latitude) / 2, longitude: (fix.longitude + dropoff.longitude) / 2 } : fix;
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

  const me = screen(fix);
  const radius = Math.max(6, fix.accuracy / metersPerPixel(fix.latitude, zoom));
  const drop = dropoff ? screen(dropoff) : null;

  return (
    <View className="flex-1 overflow-hidden bg-slate-200" onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {tiles.map((t) => (
        <Image key={t.key} source={{ uri: t.uri }} style={{ position: 'absolute', left: t.x, top: t.y, width: TILE, height: TILE }} pointerEvents="none" />
      ))}

      <View
        pointerEvents="none"
        accessibilityLabel={`Your location, accurate to about ${Math.round(fix.accuracy)} meters`}
        style={{
          position: 'absolute',
          left: me.x - radius,
          top: me.y - radius,
          width: radius * 2,
          height: radius * 2,
          borderRadius: radius,
          backgroundColor: 'rgba(2,132,199,0.15)',
          borderWidth: 1.5,
          borderColor: 'rgba(2,132,199,0.6)',
        }}
      />
      <Pin x={me.x} y={me.y} color="#0284C7" label="Pickup: your current location" />
      {drop && <Pin x={drop.x} y={drop.y} color="#F59E0B" label="Drop-off" />}

      {/* Tap layer: converts the tap position back to a coordinate. */}
      <Pressable
        ref={tapLayer}
        accessibilityLabel="Map. Tap a place to set your drop-off."
        style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        onPress={(e) => {
          // React Native Web's press event has page coordinates but no locationX/Y.
          const rect = (tapLayer.current as unknown as HTMLElement | null)?.getBoundingClientRect();
          const { pageX, pageY } = e.nativeEvent;
          if (!rect || !Number.isFinite(pageX) || !Number.isFinite(pageY)) return;
          const x = pageX - window.scrollX - rect.left;
          const y = pageY - window.scrollY - rect.top;
          onSelectDropoff(fromWorld(left + x, top + y, zoom));
        }}
      />

      <View className="absolute right-3 top-3 overflow-hidden rounded-xl border border-slate-300 bg-white">
        <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" onPress={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))} className="h-10 w-10 items-center justify-center active:bg-slate-100">
          <Text className="text-xl text-brand-navy">+</Text>
        </Pressable>
        <View className="h-px bg-slate-200" />
        <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" onPress={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))} className="h-10 w-10 items-center justify-center active:bg-slate-100">
          <Text className="text-xl text-brand-navy">−</Text>
        </Pressable>
      </View>

      <Text pointerEvents="none" className="absolute bottom-1 right-2 rounded bg-white/80 px-1 text-[10px] text-slate-600">
        © OpenStreetMap contributors
      </Text>
    </View>
  );
}
