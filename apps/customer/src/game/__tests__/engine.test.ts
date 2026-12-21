import { type Game, LANES, MAX_FRAME_MS, newGame, PEOPLE, PLAYER_Y, POOL, ROUND_MS, speed, step, steer } from '../engine';

const PERSON = 0;
const POTHOLE = PEOPLE;

/** A road with only this on it. */
function withItem(place: number, lane: number, y: number): Game {
  const g = newGame(1);
  g.nextRow = 1e9;
  Object.assign(g.items[place], { live: true, lane, y });
  return g;
}

test('a round lasts exactly 60 seconds, whatever the phone’s speed', () => {
  for (const frame of [8, 16.7, 33.4]) {
    const g = newGame(7);
    let time = 0;
    while (!g.over) {
      step(g, frame);
      time += frame;
    }
    expect(g.ms).toBe(ROUND_MS);
    expect(time).toBeGreaterThanOrEqual(ROUND_MS);
    expect(time).toBeLessThan(ROUND_MS + frame + 1);
  }
  const over = newGame(7);
  over.over = true;
  over.picked = 4;
  expect(step(over, 16)).toMatchObject({ ms: 0, picked: 4, lane: 1 });
  expect(steer(over, 1).lane).toBe(1);
});

test('a person in the tricycle’s lane gets on, once; one in another lane does not', () => {
  const same = withItem(PERSON, 1, PLAYER_Y - 10);
  const other = withItem(PERSON, 0, PLAYER_Y - 10);
  for (let i = 0; i < 60; i++) [same, other].forEach((g) => step(g, 16));
  expect([same.picked, same.bumps, other.picked]).toEqual([1, 0, 0]);
});

test('a pothole slows the tricycle for a moment and takes no passengers', () => {
  const g = withItem(POTHOLE, 1, PLAYER_Y - 1);
  g.picked = 3;
  const before = speed(g);
  step(g, 16);
  expect([g.bumps, g.picked]).toEqual([1, 3]);
  expect(speed(g)).toBeLessThan(before / 2);
  for (let i = 0; i < 80; i++) step(g, 16);
  expect(speed(g)).toBeGreaterThanOrEqual(before);
});

test('a phone that stalls cannot jump past a pothole', () => {
  const g = withItem(POTHOLE, 1, PLAYER_Y - 12);
  g.ms = ROUND_MS - 5000;
  for (let i = 0; i < 20; i++) step(g, 2000);
  expect(g.bumps).toBe(1);
  expect(g.ms).toBeLessThanOrEqual(ROUND_MS - 5000 + 20 * MAX_FRAME_MS);
});

test('steering stays on the road and takes a moment', () => {
  const g = newGame(1);
  steer(g, -1);
  steer(g, -1);
  expect(g.lane).toBe(0);
  step(g, 16);
  expect(g.x).toBeGreaterThan(0);
  for (let i = 0; i < 20; i++) step(g, 16);
  expect(g.x).toBe(0);
  for (let i = 0; i < 5; i++) steer(g, 1);
  expect(g.lane).toBe(LANES - 1);
});

test('one lane is always free, the road never runs out of places, and it gets harder', () => {
  let early = 0;
  let late = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame(seed);
    const seen = new Set<object>();
    while (!g.over) {
      step(g, 16);
      const rows = new Map<number, number>();
      const people = g.items.slice(0, PEOPLE).filter((i) => i.live);
      const live = g.items.slice(PEOPLE).filter((i) => i.live);
      expect(people.length).toBeLessThan(PEOPLE);
      expect(live.length).toBeLessThan(POOL - PEOPLE);
      for (const i of live) rows.set(i.y, (rows.get(i.y) ?? 0) + 1);
      for (const n of rows.values()) expect(n).toBeLessThan(LANES);
      const top = live.filter((i) => i.y < 0 && !seen.has(i));
      top.forEach((i) => seen.add(i));
      g.items.filter((i) => i.y > 0).forEach((i) => seen.delete(i));
      const holes = top.length;
      if (g.ms < 20_000) early += holes;
      if (g.ms > 40_000) late += holes;
    }
  }
  expect(late).toBeGreaterThan(early * 1.5);
});

test('someone who steers well picks up more than someone who does nothing', () => {
  let good = 0;
  let idle = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const a = newGame(seed);
    const b = newGame(seed);
    while (!a.over) {
      const next = a.items.slice(0, PEOPLE).filter((i) => i.live && i.y < PLAYER_Y).sort((p, q) => q.y - p.y)[0];
      if (next && next.lane !== a.lane) steer(a, Math.sign(next.lane - a.lane));
      step(a, 16);
    }
    while (!b.over) step(b, 16);
    good += a.picked;
    idle += b.picked;
  }
  expect(good).toBeGreaterThan(idle * 2);
  expect(good / 20).toBeGreaterThan(20);
});

test('the same seed gives the same road', () => {
  const [a, b, c] = [newGame(5), newGame(5), newGame(6)];
  for (let i = 0; i < 600; i++) [a, b, c].forEach((g) => step(g, 16));
  expect(a).toEqual(b);
  expect(a.items).not.toEqual(c.items);
});
