import type { LatLng } from '@itrike/shared';

import type { DeviceFix } from '../lib/useDeviceLocation';

export interface PickupMapProps {
  /** The passenger's GPS fix: the pickup point, drawn with its accuracy circle. */
  fix: DeviceFix;
  dropoff: LatLng | null;
  /** A tap on the map picks the drop-off. */
  onSelectDropoff: (point: LatLng) => void;
}
