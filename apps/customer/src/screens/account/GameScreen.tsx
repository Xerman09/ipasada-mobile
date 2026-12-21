import { passengerApi } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { PasadaDash } from '../../game/PasadaDash';
import { buzzRideFound, isSearching } from '../../game/waiting';

/**
 * The game opened from Account. If a ride is still looking for a driver, it is watched here too, and
 * the ride screen takes over once there is a driver (or the ride ended). Without signal it only plays.
 */
export function GameScreen() {
  const router = useRouter();
  const rides = useQuery({
    queryKey: ['ride-history', 'waiting'],
    queryFn: () => passengerApi.history(1),
    select: (page) => page.data.find((r) => r.status === 'PENDING')?.id ?? null,
    staleTime: 0,
    // Asked again only while there is no answer yet (no signal).
    refetchInterval: (q) => (q.state.data ? false : 15_000),
  });
  const id = rides.data ?? null;
  const ride = useQuery({ queryKey: ['booking', id], queryFn: () => passengerApi.booking(id!), enabled: !!id, refetchInterval: 4000 });
  const found = !!ride.data && !isSearching(ride.data);

  useEffect(() => {
    if (!id || !found) return;
    buzzRideFound();
    router.replace({ pathname: '/booking/[id]', params: { id } });
  }, [id, found, router]);

  return <PasadaDash />;
}
