import type { AppSeason } from '../api';
import type { RoleColors } from '../theme/roles';

// Plain logic for the seasonal look (Phase 44), without native modules so it runs in unit tests.

/** The date in the Philippines (YYYY-MM-DD) whatever the phone's time zone: seasons change at midnight there. */
export function manilaDay(ms: number): string {
  return new Date(ms + 8 * 3600_000).toISOString().slice(0, 10);
}

/** The season for a day. The server puts the one that wins first (a town fiesta, then the shorter season). */
export function seasonOn(seasons: AppSeason[], day: string): AppSeason | null {
  return seasons.find((s) => s.starts_on <= day && s.ends_on >= day) ?? null;
}

const HEX = /^#[0-9a-f]{6}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Keeps only seasons this app can draw, so a damaged file or a newer server never breaks a screen. */
export function readSeasons(value: unknown): AppSeason[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (s): s is AppSeason =>
      !!s &&
      typeof s.id === 'string' &&
      typeof s.look === 'string' &&
      typeof s.greeting === 'string' &&
      [s.starts_on, s.ends_on].every((d) => typeof d === 'string' && DAY.test(d)) &&
      [s.banner_color, s.text_color, s.accent_light, s.accent_dark].every((c) => typeof c === 'string' && HEX.test(c)),
  );
}

const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `share` of `color` over `under`, as one solid color. */
export function mix(color: string, under: string, share: number): string {
  const [a, b] = [parts(color), parts(under)];
  return `#${a.map((v, i) => Math.round(v * share + b[i] * (1 - share)).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export type AccentColors = Pick<RoleColors, 'accent' | 'accent-tint' | 'accent-ink' | 'accent-icon'>;

/** The accent colors to use: the season's, or the app's own gold when there is none. */
export function accentColors(season: AppSeason | null, scheme: 'light' | 'dark', base: RoleColors): AccentColors {
  if (!season) return { accent: base.accent, 'accent-tint': base['accent-tint'], 'accent-ink': base['accent-ink'], 'accent-icon': base['accent-icon'] };
  const accent = scheme === 'dark' ? season.accent_dark : season.accent_light;
  return { accent, 'accent-tint': mix(accent, base.surface, scheme === 'dark' ? 0.18 : 0.1), 'accent-ink': base.ink, 'accent-icon': accent };
}

/** The same colors as CSS variables, for classes such as border-accent and bg-accent-tint. */
export function accentVars(colors: AccentColors): Record<`--${string}`, string> {
  return Object.fromEntries(Object.entries(colors).map(([name, hex]) => [`--${name}`, parts(hex).join(' ')]));
}

/** Greeting and message in the person's language; Cebuano and Ilocano fall back to English, like the shared screens. */
export function seasonText(season: AppSeason, locale: string): { greeting: string; message: string | null } {
  const fil = locale === 'fil';
  return { greeting: (fil && season.greeting_fil) || season.greeting, message: (fil && season.message_fil) || season.message || null };
}
