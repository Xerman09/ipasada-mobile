import type { LatLng } from '@itrike/shared';

import type { DeviceFix } from '../lib/useDeviceLocation';
import { MapCanvas } from './map/MapCanvas';

/** Booking map: the passenger's GPS fix (pickup) with its accuracy circle, and the chosen drop-off. */
export function PickupMap({ fix, dropoff, onSelectDropoff }: { fix: DeviceFix; dropoff: LatLng | null; onSelectDropoff: (point: LatLng) => void }) {
  return (
    <MapCanvas
      accessibilityLabel="Map. Tap a place to set your drop-off."
      circle={{ center: fix, radius: fix.accuracy }}
      fit={dropoff ? [fix, dropoff] : [fix]}
      onPress={onSelectDropoff}
      markers={[
        { key: 'pickup', point: fix, color: '#0284C7', label: 'Pickup: your current location' },
        ...(dropoff ? [{ key: 'dropoff', point: dropoff, color: '#F59E0B', label: 'Drop-off' }] : []),
      ]}
    />
  );
}
