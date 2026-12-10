import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { Linking } from 'react-native';

import { accountApi } from '../api';

/** Where the phone last was, only when location is already allowed (never asks). */
async function lastKnownSpot(): Promise<{ latitude: number; longitude: number } | undefined> {
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    if (!permission.granted) return undefined;
    const fix = await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 });
    return fix ? { latitude: Number(fix.coords.latitude.toFixed(4)), longitude: Number(fix.coords.longitude.toFixed(4)) } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Phase 35.3: the user's town and its hotline, for the Safety and Help screens. Passengers send
 * where they last were (if location is already allowed); drivers get their TODA's town.
 */
export function useMyTown({ useLocation = false }: { useLocation?: boolean } = {}) {
  return useQuery({
    queryKey: ['my-town', useLocation],
    queryFn: async () => accountApi.myTown(useLocation ? await lastKnownSpot() : undefined),
    staleTime: 10 * 60_000,
  });
}

/** Opens the phone's dialer with this number. */
export function callNumber(phone: string) {
  void Linking.openURL(`tel:${phone.replace(/[^0-9+]/g, '')}`).catch(() => undefined);
}
