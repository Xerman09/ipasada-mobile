// Pasada Dash (Phase 47): the rules of the game, without any screen code so they run in unit tests.
// step() runs on the phone's UI thread for every frame, so it changes the state in place.

export const ROUND_MS = 60_000;
export const LANES = 3;
/**
 * Places for things on the road: people first, then potholes. A place always holds the same sort of
 * thing, so the screen draws each with one picture that never changes. More than fit at once.
 */
export const PEOPLE = 6;
export const POOL = 18;

/** Distances are in hundredths of the road's height, so the game is as hard on every phone. */
export const PLAYER_Y = 78;
/** How close (up or down the road) counts as reaching something. */
const REACH = 7;
const START_SPEED = 42;
const END_SPEED = 78;
const START_GAP = 46;
const END_GAP = 36;
/** A pothole slows the tricycle down for this long. */
const BUMP_MS = 1200;
const BUMP_SPEED = 0.4;
/** Lanes crossed per second. */
const STEER = 8;
/** A phone that stalls must not jump past a pothole, so one frame is never longer than this. */
export const MAX_FRAME_MS = 50;

export interface Item {
  live: boolean;
  lane: number;
  /** 0 is the top of the road, 100 the bottom. */
  y: number;
}

export interface Game {
  ms: number;
  /** The lane being steered to, and where the tricycle is now (between lanes while steering). */
  lane: number;
  x: number;
  picked: number;
  bumps: number;
  bumpMs: number;
  /** How far the road has moved. */
  road: number;
  nextRow: number;
  over: boolean;
  seed: number;
  /** Where the search for an empty place starts, so the pictures take turns. */
  turn: number;
  items: Item[];
}

export function newGame(seed: number): Game {
  'worklet';
  const items: Item[] = [];
  for (let i = 0; i < POOL; i++) items.push({ live: false, lane: 0, y: 0 });
  return { ms: 0, lane: 1, x: 1, picked: 0, bumps: 0, bumpMs: 0, road: 0, nextRow: 10, over: false, seed: seed >>> 0 || 1, turn: 0, items };
}

/** The next random number from 0 up to 1. The same seed always gives the same road. */
function random(g: Game): number {
  'worklet';
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}

/** 0 at the start of the round, 1 at the end. */
export function progress(g: Game): number {
  'worklet';
  return Math.min(1, g.ms / ROUND_MS);
}

export function speed(g: Game): number {
  'worklet';
  const full = START_SPEED + (END_SPEED - START_SPEED) * progress(g);
  return g.bumpMs > 0 ? full * BUMP_SPEED : full;
}

function put(g: Game, person: boolean, lane: number) {
  'worklet';
  const from = person ? 0 : PEOPLE;
  const count = person ? PEOPLE : POOL - PEOPLE;
  for (let i = 0; i < count; i++) {
    g.turn += 1;
    const item = g.items[from + (g.turn % count)];
    if (item.live) continue;
    item.live = true;
    item.lane = lane;
    item.y = -10;
    return;
  }
}

/** One row across the road. Potholes never fill it: one lane is always free. */
function addRow(g: Game) {
  'worklet';
  const p = progress(g);
  const free = Math.floor(random(g) * LANES);
  const holes = random(g) < 0.1 + 0.55 * p ? 2 : random(g) < 0.75 ? 1 : 0;
  const first = random(g) < 0.5 ? 1 : 2;
  if (holes > 0) put(g, false, (free + first) % LANES);
  if (holes > 1) put(g, false, (free + 3 - first) % LANES);
  if (random(g) < 0.7) put(g, true, free);
}

/** Moves the game on. Says nothing back: read picked, bumps and over. */
export function step(g: Game, frameMs: number): Game {
  'worklet';
  if (g.over) return g;
  const ms = Math.min(Math.max(0, frameMs), MAX_FRAME_MS, ROUND_MS - g.ms);
  const moved = (speed(g) * ms) / 1000;
  g.ms += ms;
  g.bumpMs = Math.max(0, g.bumpMs - ms);
  g.road += moved;

  const turn = (STEER * ms) / 1000;
  g.x = Math.abs(g.lane - g.x) <= turn ? g.lane : g.x + Math.sign(g.lane - g.x) * turn;

  for (let i = 0; i < g.items.length; i++) {
    const item = g.items[i];
    if (!item.live) continue;
    item.y += moved;
    if (Math.abs(item.y - PLAYER_Y) <= REACH && Math.abs(item.lane - g.x) < 0.5) {
      if (i < PEOPLE) {
        item.live = false;
        g.picked += 1;
      } else if (g.bumpMs <= 0) {
        item.live = false;
        g.bumps += 1;
        g.bumpMs = BUMP_MS;
      }
    }
    if (item.y > 112) item.live = false;
  }

  g.nextRow -= moved;
  if (g.nextRow <= 0) {
    addRow(g);
    g.nextRow += START_GAP + (END_GAP - START_GAP) * progress(g);
  }
  if (g.ms >= ROUND_MS) g.over = true;
  return g;
}

/** -1 steers one lane left, 1 one lane right. */
export function steer(g: Game, by: number): Game {
  'worklet';
  if (!g.over) g.lane = Math.min(LANES - 1, Math.max(0, g.lane + by));
  return g;
}
