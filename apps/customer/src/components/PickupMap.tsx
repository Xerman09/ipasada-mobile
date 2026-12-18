import { type DeviceFix, type LatLng, useMyTown } from '@itrike/shared';

import { toAreas } from './map/AreaBanner';
import { MapCanvas } from './map/MapCanvas';
import { useTl } from '../i18n';

/**
 * Booking map: the passenger's GPS fix (pickup) with its accuracy circle, and the chosen drop-off.
 * Phase 36.1: the town's roads where tricycles may not stop are drawn in red; tap one to see why.
 */
export function PickupMap({ fix, dropoff, onSelectDropoff }: { fix: DeviceFix; dropoff: LatLng | null; onSelectDropoff: (point: LatLng) => void }) {
  const tl = useTl();
  const town = useMyTown({ useLocation: true });
  return (
    <MapCanvas
      areas={toAreas(town.data?.restrictions)}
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
