import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { seasonApi } from '../api';
import { useMyTown } from '../hooks/useMyTown';
import { useSeasonStore } from './store';

/** Coming back to the app asks the server again, but not more often than this. */
const REFRESH_MS = 30 * 60_000;

/**
 * Phase 44.2: asks for the coming seasons and turns the day at midnight. Mount once, for someone
 * signed in. `useLocation` for passengers: their town is where they are; a driver's is their TODA's.
 */
export function SeasonSync({ useLocation, simple = false, pictures = true }: { useLocation: boolean; simple?: boolean; pictures?: boolean }) {
  const town = useMyTown({ useLocation });
  const saved = useSeasonStore((s) => s.town);
  // The phone often does not know where it is for a moment: keep the last town until it does.
  const name = town.data?.name ?? saved;
  const schedule = useQuery({
    queryKey: ['season', name],
    queryFn: () => seasonApi.get(name),
    enabled: town.isFetched,
    staleTime: REFRESH_MS,
  });
  const { refetch } = schedule;

  useEffect(() => useSeasonStore.setState({ simple, pictures }), [simple, pictures]);

  useEffect(() => {
    if (schedule.data) useSeasonStore.getState().setSchedule(schedule.data, name);
  }, [schedule.data, name]);

  const updatedAt = schedule.dataUpdatedAt;
  const known = town.isFetched;
  useEffect(() => {
    const { tick } = useSeasonStore.getState();
    const timer = setInterval(tick, 60_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      tick();
      if (known && Date.now() - updatedAt > REFRESH_MS) void refetch();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refetch, updatedAt, known]);

  return null;
}
