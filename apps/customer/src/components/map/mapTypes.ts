import type { LatLng } from '@itrike/shared';

export interface MapMarker {
  key: string;
  point: LatLng;
  color: string;
  /** Read by screen readers and shown as the pin title. */
  label: string;
}

export interface MapCanvasProps {
  markers: MapMarker[];
  /** e.g. the GPS accuracy circle around the passenger. */
  circle?: { center: LatLng; radius: number };
  /** Points to keep in view; the map refits when they move noticeably (about 100 m). */
  fit: LatLng[];
  onPress?: (point: LatLng) => void;
  accessibilityLabel: string;
}

/** Changes only when a point moves about 100 m, so small GPS updates do not refit the map. */
export function fitKey(points: LatLng[]): string {
  return points.map((p) => `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}`).join('|');
}
