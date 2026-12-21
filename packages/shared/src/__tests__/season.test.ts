import type { AppSeason } from '../api';
import { accentColors, accentVars, manilaDay, mix, readSeasons, seasonOn, seasonText } from '../season/pick';
import { roles } from '../theme/roles';

const season = (look: string, starts_on: string, ends_on: string): AppSeason => ({
  id: look,
  look,
  starts_on,
  ends_on,
  greeting: `Hello ${look}`,
  greeting_fil: `Kumusta ${look}`,
  message: null,
  message_fil: null,
  banner_color: '#14532D',
  text_color: '#FFFFFF',
  accent_light: '#B91C1C',
  accent_dark: '#FCA5A5',
});
// As the server sends them on December 21: the one that wins first.
const seasons = [season('VALENTINES', '2027-02-10', '2027-02-15'), season('NEW_YEAR', '2026-12-27', '2027-01-05'), season('CHRISTMAS', '2026-11-15', '2026-12-26')];

test('seasons change at midnight in the Philippines', () => {
  expect(manilaDay(Date.parse('2026-12-26T15:59:00Z'))).toBe('2026-12-26');
  expect(manilaDay(Date.parse('2026-12-26T16:00:00Z'))).toBe('2026-12-27');
});

test('a saved schedule starts and ends each season without signal', () => {
  const look = (day: string) => seasonOn(seasons, day)?.look ?? null;
  expect(['2026-12-21', '2026-12-26', '2026-12-27', '2027-01-05', '2027-01-06', '2027-02-10', '2027-06-01'].map(look)).toEqual([
    'CHRISTMAS',
    'CHRISTMAS',
    'NEW_YEAR',
    'NEW_YEAR',
    null,
    'VALENTINES',
    null,
  ]);
});

test('when two overlap, the first in the list shows', () => {
  const fiesta = season('FIESTA', '2026-12-20', '2026-12-22');
  expect(seasonOn([fiesta, ...seasons], '2026-12-21')?.look).toBe('FIESTA');
  expect(seasonOn([fiesta, ...seasons], '2026-12-23')?.look).toBe('CHRISTMAS');
});

test('a damaged file or an answer with missing colors is ignored', () => {
  expect(readSeasons(null)).toEqual([]);
  expect(readSeasons('x')).toEqual([]);
  expect(readSeasons([null, {}, { ...seasons[0], accent_dark: 'red' }, seasons[1]])).toEqual([seasons[1]]);
});

test('without a season the accent is the app’s own gold', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const base = roles[scheme];
    expect(accentColors(null, scheme, base)).toEqual({
      accent: base.gold,
      'accent-tint': base['gold-tint'],
      'accent-ink': base['gold-ink'],
      'accent-icon': base['gold-icon'],
    });
  }
});

test('a season changes only the accent, and the classes get the same colors', () => {
  const light = accentColors(seasons[0], 'light', roles.light);
  expect(light).toEqual({ accent: '#B91C1C', 'accent-tint': '#F8E8E8', 'accent-ink': roles.light.ink, 'accent-icon': '#B91C1C' });
  expect(accentColors(seasons[0], 'dark', roles.dark).accent).toBe('#FCA5A5');
  expect(accentVars(light)['--accent']).toBe('185 28 28');
  expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
});

test('the greeting follows the language, and falls back to English', () => {
  expect(seasonText(seasons[0], 'fil').greeting).toBe('Kumusta VALENTINES');
  expect(seasonText(seasons[0], 'ceb').greeting).toBe('Hello VALENTINES');
  expect(seasonText({ ...seasons[0], greeting_fil: null }, 'fil').greeting).toBe('Hello VALENTINES');
});
