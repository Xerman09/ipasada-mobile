import { MAX_ZOOM, MIN_ZOOM, planTownMap, tilesAt, tileUrl } from '../tileMath';

// Around Lipa City's terminals, with the 3 km margin the server adds.
const lipa = { south: 13.91, west: 121.13, north: 13.97, east: 121.19 };

test('the tiles at a zoom cover the area, north-west to south-east', () => {
  const z14 = tilesAt(lipa, 14);
  // Worked out by hand from the standard web map tile formula.
  expect(z14).toContainEqual({ z: 14, x: 13706, y: 7551 }); // the middle: 13.94 N, 121.16 E
  const xs = z14.map((t) => t.x);
  const ys = z14.map((t) => t.y);
  expect(Math.max(...xs) - Math.min(...xs) + 1).toBe(4);
  expect(Math.max(...ys) - Math.min(...ys) + 1).toBe(4);
  expect(z14).toHaveLength(16);
});

test('a town is saved from the whole-town view down to street level', () => {
  const plan = planTownMap(lipa);
  expect(plan.maxZoom).toBe(MAX_ZOOM);
  expect(new Set(plan.tiles.map((t) => t.z))).toEqual(new Set([12, 13, 14, 15, 16, 17]));
  expect(plan.tiles.length).toBeLessThanOrEqual(2500);
});

test('a big area drops the deepest zooms to stay under the limit', () => {
  const wide = { south: 13.8, west: 121.0, north: 14.1, east: 121.3 };
  const plan = planTownMap(wide);
  expect(plan.maxZoom).toBeLessThan(MAX_ZOOM);
  expect(plan.maxZoom).toBeGreaterThanOrEqual(MIN_ZOOM);
  expect(plan.tiles.length).toBeLessThanOrEqual(2500);
});

test('the tile address fills the template', () => {
  expect(tileUrl('https://tiles.example/{z}/{x}/{y}.png', { z: 15, x: 27409, y: 15163 })).toBe('https://tiles.example/15/27409/15163.png');
});
