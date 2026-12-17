import { isLight } from '../lightMode';

// jest.mock calls are hoisted above the import.
jest.mock('@react-native-community/netinfo', () => ({ useNetInfo: () => ({ type: 'wifi' }) }));
jest.mock('expo-secure-store', () => ({ getItemAsync: async () => null, setItemAsync: async () => undefined }));
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));

test('auto turns light mode on only for 2G and 3G mobile data', () => {
  expect(isLight('auto', { type: 'cellular', details: { cellularGeneration: '2g' } })).toBe(true);
  expect(isLight('auto', { type: 'cellular', details: { cellularGeneration: '3g' } })).toBe(true);
  expect(isLight('auto', { type: 'cellular', details: { cellularGeneration: '4g' } })).toBe(false);
  expect(isLight('auto', { type: 'cellular', details: { cellularGeneration: null } })).toBe(false);
  expect(isLight('auto', { type: 'wifi', details: {} })).toBe(false);
  expect(isLight('auto', { type: 'unknown', details: null })).toBe(false);
});

test('the passenger’s own choice wins over the connection', () => {
  expect(isLight('on', { type: 'wifi' })).toBe(true);
  expect(isLight('off', { type: 'cellular', details: { cellularGeneration: '2g' } })).toBe(false);
});
