import type { MyTown } from '@itrike/shared';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { planTownMap, tileUrl } from './tileMath';

/**
 * Phase 40.2: a map that still draws without signal. When the build sets a tile server
 * (EXPO_PUBLIC_MAP_TILES_URL, a {z}/{x}/{y} template), the map draws its tiles and keeps every
 * tile it shows on the phone. The passenger can also save their whole town ahead of time
 * (Settings → Map without signal). Without signal, the map draws from what is saved.
 *
 * The tile server must allow apps to save its tiles: Google's map and the public
 * tile.openstreetmap.org do not, so with no tile server set the map stays as it was and saving
 * is not offered. EXPO_PUBLIC_MAP_TILES_ATTRIBUTION is shown on the map (e.g. "© OpenStreetMap").
 */
export const TILE_URL = process.env.EXPO_PUBLIC_MAP_TILES_URL || null;
export const TILE_ATTRIBUTION = process.env.EXPO_PUBLIC_MAP_TILES_ATTRIBUTION || null;
/** Tiles older than this are fetched again when there is signal. */
export const TILE_MAX_AGE_SECONDS = 30 * 24 * 3600;

const FOLDER = 'map-tiles';
const MARKER = 'saved-town.json';
const PARALLEL = 4;

/** Saving works only in the phone apps, with a tile server set. */
export const canSaveMap = Platform.OS !== 'web' && TILE_URL !== null;

export interface SavedMap {
  town: string;
  savedAt: string;
  tiles: number;
  bytes: number;
}

function folder(): Directory {
  return new Directory(Paths.document, FOLDER);
}

/** Where the map keeps its tiles (react-native-maps reads and writes {z}/{x}/{y} there). */
export function tileCachePath(): string | undefined {
  if (!canSaveMap) return undefined;
  const dir = folder();
  dir.create({ intermediates: true, idempotent: true });
  return dir.uri;
}

/** The town saved last, if any. */
export async function savedTownMap(): Promise<SavedMap | null> {
  if (!canSaveMap) return null;
  try {
    const marker = new File(folder(), MARKER);
    return marker.exists ? (JSON.parse(await marker.text()) as SavedMap) : null;
  } catch {
    return null;
  }
}

/**
 * Downloads every tile of the town that is not saved yet. Calls onProgress as it goes; stops
 * early when cancelled() turns true. Throws when nothing at all could be downloaded.
 */
export async function saveTownMap(
  town: NonNullable<MyTown>,
  onProgress: (done: number, total: number) => void,
  cancelled: () => boolean,
): Promise<SavedMap> {
  if (!canSaveMap || !TILE_URL || !town.area) throw new Error('Saving the map is not available.');
  const { tiles } = planTownMap(town.area);
  const root = folder();
  root.create({ intermediates: true, idempotent: true });

  let done = 0;
  let failed = 0;
  let bytes = 0;
  let next = 0;
  const worker = async () => {
    while (next < tiles.length && !cancelled()) {
      const t = tiles[next++];
      const file = new File(root, String(t.z), String(t.x), String(t.y));
      try {
        if (!file.exists) {
          new Directory(root, String(t.z), String(t.x)).create({ intermediates: true, idempotent: true });
          await File.downloadFileAsync(tileUrl(TILE_URL, t), file, { idempotent: true });
        }
        bytes += file.size ?? 0;
      } catch {
        failed++;
      }
      onProgress(++done, tiles.length);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));

  if (failed === done) throw new Error('No map tiles could be downloaded.');
  const saved: SavedMap = { town: town.name, savedAt: new Date().toISOString(), tiles: done - failed, bytes };
  const marker = new File(root, MARKER);
  if (!marker.exists) marker.create();
  await marker.write(JSON.stringify(saved));
  return saved;
}

/** Deletes every saved tile, the town's and those kept while browsing. */
export function removeTownMap(): void {
  if (!canSaveMap) return;
  const dir = folder();
  if (dir.exists) dir.delete();
}
