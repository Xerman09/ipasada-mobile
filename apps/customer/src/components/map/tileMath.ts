/** Phase 40.2: which map tiles cover a town. Plain math, so it is unit-tested. */
export interface Area {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface TileId {
  z: number;
  x: number;
  y: number;
}

const lonToX = (lon: number, z: number) => Math.floor(((lon + 180) / 360) * 2 ** z);
const latToY = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};

/** Every tile at zoom z touching the area. */
export function tilesAt(area: Area, z: number): TileId[] {
  const x0 = lonToX(area.west, z);
  const x1 = lonToX(area.east, z);
  const y0 = latToY(area.north, z); // y grows southward
  const y1 = latToY(area.south, z);
  const out: TileId[] = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push({ z, x, y });
  return out;
}

/** From a whole-town view to street level. */
export const MIN_ZOOM = 12;
export const MAX_ZOOM = 17;
/** About 40 MB at most: a big town keeps fewer street-level zooms. */
export const TILE_LIMIT = 2500;

/** The tiles to save: zooms MIN_ZOOM up, as deep as the limit allows. */
export function planTownMap(area: Area, limit = TILE_LIMIT): { tiles: TileId[]; maxZoom: number } {
  let tiles: TileId[] = [];
  let maxZoom = MIN_ZOOM - 1;
  for (let z = MIN_ZOOM; z <= MAX_ZOOM; z++) {
    const next = tilesAt(area, z);
    if (tiles.length + next.length > limit && z > MIN_ZOOM) break;
    tiles = tiles.concat(next);
    maxZoom = z;
  }
  return { tiles, maxZoom };
}

/** The tile's web address from a {z}/{x}/{y} template. */
export function tileUrl(template: string, t: TileId): string {
  return template.replace('{z}', String(t.z)).replace('{x}', String(t.x)).replace('{y}', String(t.y));
}
