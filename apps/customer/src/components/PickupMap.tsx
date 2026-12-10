import type { DeviceFix, LatLng } from '@itrike/shared';

import { MapCanvas } from './map/MapCanvas';
import { useTl } from '../i18n';

/** Booking map: the passenger's GPS fix (pickup) with its accuracy circle, and the chosen drop-off. */
export function PickupMap({ fix, dropoff, onSelectDropoff }: { fix: DeviceFix; dropoff: LatLng | null; onSelectDropoff: (point: LatLng) => void }) {
  const tl = useTl();
  return (
    <MapCanvas
      accessibilityLabel={tl('Map. Tap a place to set your drop-off.')}
      circle={{ center: fix, radius: fix.accuracy }}
      fit={dropoff ? [fix, dropoff] : [fix]}
      onPress={onSelectDropoff}
      markers={[
        { key: 'pickup', point: fix, color: '#047857', label: tl('Pickup: your current location') },
        ...(dropoff ? [{ key: 'dropoff', point: dropoff, color: '#D97707', label: tl('Drop-off') }] : []),
      ]}
    />
  );
}
