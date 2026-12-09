/// <reference types="jest" />
import { normalizePhone } from '../ui/phone';

describe('normalizePhone', () => {
  it.each([
    ['09171234567', '+639171234567'],
    ['9171234567', '+639171234567'],
    ['639171234567', '+639171234567'],
    ['+639171234567', '+639171234567'],
    ['0917 123 4567', '+639171234567'],
    ['(0917) 123-4567', '+639171234567'],
  ])('turns %s into %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it('gives a number the sign-in check rejects when digits are missing', () => {
    expect(/^\+639\d{9}$/.test(normalizePhone('0917123'))).toBe(false);
  });
});
