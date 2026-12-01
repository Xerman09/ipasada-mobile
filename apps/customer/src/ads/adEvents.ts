import { adApi, type AdEvent, newIdempotencyKey, useAuthStore } from '@itrike/shared';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';

/**
 * Ad views, taps and hides, sent in small batches so they cost little data and work on weak
 * signal. Events wait in memory and go every 30 seconds, when 10 are waiting, or when the app is
 * sent to the background. A failed send keeps them for the next try (up to 100; the oldest are
 * dropped first). Each event has its own id, so a batch that is sent twice counts once.
 */
const FLUSH_EVERY_MS = 30_000;
const FLUSH_AT = 10;
const MAX_WAITING = 100;
const BATCH = 50;

let queue: AdEvent[] = [];
let sending = false;
let timer: ReturnType<typeof setInterval> | null = null;

export function trackAd(e: Omit<AdEvent, 'id' | 'occurred_at'>) {
  queue.push({ ...e, id: newIdempotencyKey(), occurred_at: new Date().toISOString() });
  if (queue.length > MAX_WAITING) queue = queue.slice(-MAX_WAITING);
  start();
  if (queue.length >= FLUSH_AT || e.type !== 'VIEW') void flushAdEvents();
}

export async function flushAdEvents() {
  if (sending || queue.length === 0) return;
  sending = true;
  const batch = queue.slice(0, BATCH);
  try {
    await adApi.sendEvents(batch);
    queue = queue.filter((e) => !batch.includes(e));
  } catch {
    // Kept for the next try.
  } finally {
    sending = false;
  }
}

/** Drop what is waiting (on sign-out, so one account's events are never sent as another's). */
export function clearAdEvents() {
  queue = [];
}

function start() {
  if (timer) return;
  timer = setInterval(() => void flushAdEvents(), FLUSH_EVERY_MS);
  AppState.addEventListener('change', (s) => {
    if (s !== 'active') void flushAdEvents();
  });
  useAuthStore.subscribe((s) => {
    if (!s.user) clearAdEvents();
  });
}

// --- "Hide for today" -------------------------------------------------------------------------
// The server stops serving a hidden ad once the HIDE event arrives; this keeps it hidden on the
// phone at once, and while offline.

const web = Platform.OS === 'web';
const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
const hiddenKey = 'itrike.ads.hidden';
let hidden: { day: string; ids: string[] } | null = null;

async function loadHidden() {
  if (hidden && hidden.day === today()) return hidden;
  try {
    const raw = web ? (globalThis.localStorage?.getItem(hiddenKey) ?? null) : await SecureStore.getItemAsync(hiddenKey);
    const parsed = raw ? (JSON.parse(raw) as { day: string; ids: string[] }) : null;
    hidden = parsed && parsed.day === today() ? parsed : { day: today(), ids: [] };
  } catch {
    hidden = { day: today(), ids: [] };
  }
  return hidden;
}

export async function isAdHiddenToday(id: string) {
  return (await loadHidden()).ids.includes(id);
}

export async function hideAdToday(id: string) {
  const h = await loadHidden();
  if (!h.ids.includes(id)) h.ids = [...h.ids, id].slice(-30);
  const raw = JSON.stringify(h);
  try {
    if (web) globalThis.localStorage?.setItem(hiddenKey, raw);
    else await SecureStore.setItemAsync(hiddenKey, raw);
  } catch {
    // Still hidden for this session.
  }
}
