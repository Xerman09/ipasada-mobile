import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { create } from 'zustand';

/** What Pasada Dash (Phase 47) keeps on this phone, in a file so it is there without signal. */
interface Saved {
  /** The last answer from the server about GAME_ENABLED in Configuration. */
  on: boolean;
  /** Most passengers picked up in one round. Only on this phone: nothing is sent or ranked. */
  best: number;
  /** Short vibrations while playing: off until the player turns them on. */
  buzz: boolean;
}

interface GameState extends Saved {
  load: () => void;
  setOn: (on: boolean) => void;
  setBuzz: (buzz: boolean) => void;
  /** Keeps a finished round if it is the best so far. */
  finish: (picked: number) => void;
}

const web = Platform.OS === 'web';
const NAME = 'itrike.customer.game';
const file = () => new File(Paths.document, `${NAME}.json`);

export const useGameStore = create<GameState>((set, get) => {
  const save = (change: Partial<Saved>) => {
    set(change);
    const { on, best, buzz } = get();
    try {
      const text = JSON.stringify({ on, best, buzz } satisfies Saved);
      if (web) globalThis.localStorage?.setItem(NAME, text);
      else file().write(text);
    } catch {
      // Not saved (no space): it still applies until the app closes.
    }
  };
  return {
    on: false,
    best: 0,
    buzz: false,
    load: () => {
      try {
        const text = web ? globalThis.localStorage?.getItem(NAME) : file().exists ? file().textSync() : null;
        const saved = text ? (JSON.parse(text) as Partial<Saved>) : {};
        set({ on: saved.on === true, best: Number.isInteger(saved.best) ? Math.max(0, saved.best!) : 0, buzz: saved.buzz === true });
      } catch {
        // A damaged file only means starting again without a best score.
      }
    },
    setOn: (on) => {
      if (on !== get().on) save({ on });
    },
    setBuzz: (buzz) => save({ buzz }),
    finish: (picked) => {
      if (picked > get().best) save({ best: picked });
    },
  };
});
