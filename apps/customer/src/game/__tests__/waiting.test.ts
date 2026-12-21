import { isSearching } from '../waiting';

jest.mock('expo-haptics', () => ({}));

const driver = { full_name: 'Ben Cruz', plate_number: 'ABC 123' };

test('the game may only stay open while a ride has no driver', () => {
  expect(isSearching({ booking: { status: 'PENDING' }, dispatch: { driver: null } })).toBe(true);
  // Joined a trip that is already going, before the status changes.
  expect(isSearching({ booking: { status: 'PENDING' }, dispatch: { driver } })).toBe(false);
  for (const status of ['ACCEPTED', 'BOARDED', 'COMPLETED', 'CANCELLED'] as const) expect(isSearching({ booking: { status }, dispatch: { driver: null } })).toBe(false);
  expect(isSearching(undefined)).toBe(false);
});
