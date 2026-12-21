/** The current trip survives closing the app without signal, and never outlives the trip or the sign-in. */
import { QueryClient } from '@tanstack/react-query';

let mockClient: QueryClient;
let mockUser: { id: string } | null;
const mockMem = new Map<string, string>();
jest.mock('@itrike/shared', () => ({
  get queryClient() {
    return mockClient;
  },
  useAuthStore: { getState: () => ({ user: mockUser }) },
}));
jest.mock('../storage', () => ({
  storage: { get: async (k: string) => mockMem.get(k) ?? null, set: async (k: string, v: string) => void mockMem.set(k, v), remove: async (k: string) => void mockMem.delete(k) },
}));

// eslint-disable-next-line import/first
import { keepTrip } from '../savedTrip';

const KEY = ['current-trip'];
const trip = { id: 't1', bookings: [{ id: 'b1', status: 'ACCEPTED' }] };
const settle = () => new Promise((r) => setTimeout(r, 5));
const shown = () => mockClient.getQueryData(KEY);
let stop: () => void = () => undefined;

/** The app is closed (the phone keeps its storage) and opened again by this driver. */
async function open(id = 'd1') {
  mockUser = { id };
  mockClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  stop = keepTrip(id);
  await settle();
}

beforeEach(() => mockMem.clear());

test('a trip is back after reopening, with its latest changes', async () => {
  await open();
  mockClient.setQueryData(KEY, trip);
  await settle();
  const boarded = { ...trip, bookings: [{ id: 'b1', status: 'BOARDED' }] };
  mockClient.setQueryData(KEY, boarded, { updatedAt: Date.now() + 1 });
  await settle();
  await open();
  expect(shown()).toEqual(boarded);
});

test('the server saying there is no trip removes it', async () => {
  await open();
  mockClient.setQueryData(KEY, trip);
  await settle();
  mockClient.setQueryData(KEY, null, { updatedAt: Date.now() + 1 });
  await settle();
  expect(mockMem.size).toBe(0);
  await open();
  expect(shown()).toBeUndefined();
});

test('an answer that came first is not replaced by the saved trip', async () => {
  await open();
  mockClient.setQueryData(KEY, trip);
  await settle();
  mockClient = new QueryClient();
  stop = keepTrip('d1');
  mockClient.setQueryData(KEY, null);
  await settle();
  expect(shown()).toBeNull();
  expect(mockMem.size).toBe(0);
});

test('signing out removes it, and another driver never sees it', async () => {
  await open();
  mockClient.setQueryData(KEY, trip);
  await settle();
  await open('d2');
  expect(shown()).toBeUndefined();

  mockUser = null;
  stop();
  await settle();
  expect(mockMem.size).toBe(0);
});

test('a trip not confirmed for 12 hours, or a broken copy, is ignored; reopening does not make it newer', async () => {
  const at = Date.now() - 11 * 3600_000;
  mockMem.set('itrike.rider.current-trip.v1', JSON.stringify({ userId: 'd1', at, trip }));
  await open();
  expect(shown()).toEqual(trip);
  expect(JSON.parse(mockMem.get('itrike.rider.current-trip.v1')!).at).toBe(at);

  mockMem.set('itrike.rider.current-trip.v1', JSON.stringify({ userId: 'd1', at: Date.now() - 13 * 3600_000, trip }));
  await open();
  expect(shown()).toBeUndefined();
  mockMem.set('itrike.rider.current-trip.v1', '{oops');
  await open();
  expect(shown()).toBeUndefined();
});
