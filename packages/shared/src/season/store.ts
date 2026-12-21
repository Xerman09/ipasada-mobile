import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { create } from 'zustand';

import type { AppSeason } from '../api';
import { getConfig } from '../config';
import { manilaDay, readSeasons, seasonOn } from './pick';

/**
 * Phase 44: the seasonal look, kept on the phone. The server sends the coming weeks, so a season
 * starts and ends on its dates without signal. In a file, not SecureStore, which is for small secrets.
 */
interface Saved {
  seasons: AppSeason[];
  /** The town they were sent for: used again when the phone does not know where it is yet. */
  town: string | null;
  /** The "Seasonal look" switch. */
  on: boolean;
  /** The banner the person closed, until the next season. */
  closed: string | null;
}

interface SeasonState extends Saved {
  /** Today in the Philippines; moves on at midnight while the app is open. */
  day: string;
  /** Simple mode shows no seasonal look at all. */
  simple: boolean;
  /** Data saver: colors without pictures. */
  pictures: boolean;
  load: () => void;
  setSchedule: (seasons: AppSeason[], town: string | null) => void;
  setOn: (on: boolean) => void;
  close: (season: AppSeason) => void;
  tick: () => void;
}

const web = Platform.OS === 'web';
const name = () => `itrike.${getConfig().app}.season`;
const file = () => new File(Paths.document, `${name()}.json`);

/** One run of a season: closing this year's banner does not close next year's. */
export const seasonRun = (s: AppSeason) => `${s.id}:${s.starts_on}`;

export const useSeasonStore = create<SeasonState>((set, get) => {
  const save = (change: Partial<Saved>) => {
    set(change);
    const { seasons, town, on, closed } = get();
    try {
      const text = JSON.stringify({ seasons, town, on, closed } satisfies Saved);
      if (web) globalThis.localStorage?.setItem(name(), text);
      else file().write(text);
    } catch {
      // Not saved (no space): it still applies until the app closes.
    }
  };
  return {
    seasons: [],
    town: null,
    on: true,
    closed: null,
    day: manilaDay(Date.now()),
    simple: false,
    pictures: true,
    load: () => {
      try {
        const text = web ? globalThis.localStorage?.getItem(name()) : file().exists ? file().textSync() : null;
        const saved = text ? (JSON.parse(text) as Partial<Saved>) : {};
        set({ seasons: readSeasons(saved.seasons), town: saved.town ?? null, on: saved.on !== false, closed: saved.closed ?? null });
      } catch {
        // A damaged file just means the normal look until the next answer from the server.
      }
    },
    setSchedule: (seasons, town) => save({ seasons: readSeasons(seasons), town }),
    setOn: (on) => save({ on }),
    close: (season) => save({ closed: seasonRun(season) }),
    tick: () => {
      const day = manilaDay(Date.now());
      if (day !== get().day) set({ day });
    },
  };
});

/** The season to show now, or null: none today, switched off, or simple mode. */
export function useSeason(): AppSeason | null {
  return useSeasonStore((s) => (s.on && !s.simple ? seasonOn(s.seasons, s.day) : null));
}
