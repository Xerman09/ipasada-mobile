/// <reference types="jest" />
// Every language falls back to English for a string it doesn't have yet.
import { ceb } from '../ceb';
import { en, type StringKey } from '../en';
import { fil } from '../fil';
import { ilo } from '../ilo';
import { translate } from '../index';

jest.mock('@itrike/shared', () => ({}));
jest.mock('@tanstack/react-query', () => ({}));

const keys = Object.keys(en) as StringKey[];

describe('translate', () => {
  it.each([
    ['fil', fil],
    ['ceb', ceb],
    ['ilo', ilo],
  ] as const)('%s only has strings that English has', (_locale, dictionary) => {
    const extra = Object.keys(dictionary).filter((key) => !(key in en));
    expect(extra).toEqual([]);
  });

  it.each(['ceb', 'ilo'] as const)('%s falls back to English for a missing string', (locale) => {
    const dictionary: Partial<Record<StringKey, string>> = locale === 'ceb' ? ceb : ilo;
    const missing = keys.find((key) => dictionary[key] === undefined);
    if (!missing) return; // fully translated: nothing to fall back
    expect(translate(locale, missing)).toBe(en[missing]);
  });

  it('uses the translation when there is one', () => {
    const key = keys.find((k) => fil[k] !== undefined && fil[k] !== en[k]);
    expect(key).toBeDefined();
    expect(translate('fil', key!)).toBe(fil[key!]);
  });

  it('never returns an empty string in any language', () => {
    for (const locale of ['en', 'fil', 'ceb', 'ilo'] as const) {
      for (const key of keys) expect(translate(locale, key)).not.toBe('');
    }
  });

  it('fills in {placeholders}', () => {
    const key = keys.find((k) => /\{\w+\}/.test(en[k]));
    expect(key).toBeDefined();
    const name = en[key!].match(/\{(\w+)\}/)![1];
    expect(translate('en', key!, { [name]: 'Juan' })).toContain('Juan');
  });
});
