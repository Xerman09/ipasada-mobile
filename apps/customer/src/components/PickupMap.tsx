import { useEffect, useRef } from 'react';
import MapView, { Circle, Marker } from 'react-native-maps';

import type { PickupMapProps } from './pickupMapTypes';

/** Phones: the native map (Google Maps on Android, Apple Maps on iOS). */
export function PickupMap({ fix, dropoff, onSelectDropoff }: PickupMapProps) {
  const map = useRef<MapView>(null);

  // Keep both pins in view once a drop-off is chosen.
  useEffect(() => {
    if (!dropoff) return;
    map.current?.fitToCoordinates([fix, dropoff], { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true });
  }, [dropoff, fix]);

  return (
    <MapView
      ref={map}
      style={{ flex: 1 }}
      initialRegion={{ latitude: fix.latitude, longitude: fix.longitude, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
      onPress={(e) => onSelectDropoff(e.nativeEvent.coordinate)}
      accessibilityLabel="Map. Tap a place to set your drop-off."
    >
      <Circle center={fix} radius={fix.accuracy} strokeColor="rgba(2,132,199,0.6)" fillColor="rgba(2,132,199,0.15)" />
      <Marker coordinate={fix} title="Pickup" description="Your current location" pinColor="#0284C7" />
      {dropoff && <Marker coordinate={dropoff} title="Drop-off" pinColor="#F59E0B" />}
    </MapView>
  );
}
