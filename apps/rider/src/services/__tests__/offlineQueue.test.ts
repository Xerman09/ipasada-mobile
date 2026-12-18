/**
 * Phase 40.1: trip steps saved without signal are sent in order, with the time they were tapped,
 * and errand mockPhotos are kept until the server has them.
 */
const mockApi = {
  arrive: jest.fn(),
  pickup: jest.fn(),
  errandPickup: jest.fn(),
  dropoff: jest.fn(),
  completeTrip: jest.fn(),
};
let mockOnline = true;
const mockPhotos = { keepPhoto: jest.fn(), photoExists: jest.fn(), dropPhoto: jest.fn() };

jest.mock('@itrike/shared', () => ({
  authErrorMessage: (e: { response?: { data?: { message?: string } } }) => e?.response?.data?.message ?? 'error',
  driverApi: mockApi,
  queryClient: { setQueryData: jest.fn(), invalidateQueries: jest.fn() },
}));
jest.mock('@react-native-community/netinfo', () => ({
  fetch: async () => ({ isConnected: mockOnline }),
  addEventListener: () => () => undefined,
}));
jest.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove: () => undefined }) } }));
// Outside a component the hook just reads the store.
jest.mock('react', () => ({ useSyncExternalStore: (_subscribe: unknown, snapshot: () => unknown) => snapshot() }));
jest.mock('../storage', () => {
  const mem = new Map<string, string>();
  return { storage: { get: async (k: string) => mem.get(k) ?? null, set: async (k: string, v: string) => void mem.set(k, v), remove: async (k: string) => void mem.delete(k) } };
});
jest.mock('../offlinePhotos', () => mockPhotos);

type Queue = typeof import('../offlineQueue');
const noAnswer = () => Promise.reject(new Error('Network request failed'));
const refused = (status: number, message: string) => Promise.reject({ response: { status, data: { message } } });

let q: Queue;
beforeEach(() => {
  jest.resetModules();
  Object.values(mockApi).forEach((f) => f.mockReset().mockResolvedValue({}));
  mockPhotos.keepPhoto.mockReset().mockImplementation(async (p) => ({ ...p, uri: 'file:///doc/trip-mockPhotos/kept.jpg' }));
  mockPhotos.photoExists.mockReset().mockReturnValue(true);
  mockPhotos.dropPhoto.mockReset();
  mockOnline = true;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    q = require('../offlineQueue');
  });
});

test('steps saved offline are sent in order, with the time they were tapped', async () => {
  mockOnline = false;
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-17T08:00:00Z'));
  expect(await q.submit({ kind: 'pickup', tripId: 't1', bookingId: 'b1', pin: '1234' })).toEqual({ status: 'queued' });
  (Date.now as jest.Mock).mockReturnValue(Date.parse('2026-12-17T08:12:00Z'));
  expect(await q.submit({ kind: 'dropoff', tripId: 't1', bookingId: 'b1' })).toEqual({ status: 'queued' });
  (Date.now as jest.Mock).mockReturnValue(Date.parse('2026-12-17T08:13:00Z'));
  await q.submit({ kind: 'complete', tripId: 't1' });
  expect(mockApi.pickup).not.toHaveBeenCalled();

  mockOnline = true;
  const order: string[] = [];
  mockApi.pickup.mockImplementation(async () => void order.push('pickup'));
  mockApi.dropoff.mockImplementation(async () => void order.push('dropoff'));
  mockApi.completeTrip.mockImplementation(async () => void order.push('complete'));
  await q.flush();

  expect(order).toEqual(['pickup', 'dropoff', 'complete']);
  expect(mockApi.pickup).toHaveBeenCalledWith('b1', '1234', '2026-12-17T08:00:00.000Z');
  expect(mockApi.dropoff).toHaveBeenCalledWith('b1', undefined, '2026-12-17T08:12:00.000Z', undefined, undefined);
  expect(mockApi.completeTrip).toHaveBeenCalledWith('t1', '2026-12-17T08:13:00.000Z');
  jest.restoreAllMocks();
});

test('no answer keeps the step and everything after it', async () => {
  mockApi.pickup.mockImplementation(noAnswer);
  expect(await q.submit({ kind: 'pickup', tripId: 't1', bookingId: 'b1', pin: '1234' })).toEqual({ status: 'queued' });
  await q.submit({ kind: 'dropoff', tripId: 't1', bookingId: 'b1' });
  expect(mockApi.dropoff).not.toHaveBeenCalled(); // never sent ahead of the boarding

  mockApi.pickup.mockResolvedValue({});
  await q.flush();
  expect(mockApi.dropoff).toHaveBeenCalledTimes(1);
});

test('a step the trip is already past (409) is dropped quietly; a refusal is shown', async () => {
  mockApi.arrive.mockImplementation(() => refused(409, 'Already arrived.'));
  expect((await q.submit({ kind: 'arrive', tripId: 't1', bookingId: 'b1' })).status).toBe('sent');

  mockApi.pickup.mockImplementation(() => refused(422, 'Invalid Boarding PIN. Boarding denied.'));
  const r = await q.submit({ kind: 'pickup', tripId: 't1', bookingId: 'b1', pin: '0000' });
  expect(r).toMatchObject({ status: 'rejected', message: 'Invalid Boarding PIN. Boarding denied.' });
});

test('an errand photo is kept in the app folder and deleted once sent', async () => {
  mockOnline = false;
  const photo = { uri: 'file:///cache/ImagePicker/abc.jpg', mimeType: 'image/jpeg' };
  await q.submit({ kind: 'errand-pickup', tripId: 't1', bookingId: 'b1', photo, itemCost: 120 });
  expect(mockPhotos.keepPhoto).toHaveBeenCalledWith(photo);
  expect(mockPhotos.dropPhoto).not.toHaveBeenCalled();

  mockOnline = true;
  await q.flush();
  const kept = { uri: 'file:///doc/trip-mockPhotos/kept.jpg', mimeType: 'image/jpeg' };
  expect(mockApi.errandPickup).toHaveBeenCalledWith('b1', kept, 120, expect.any(String));
  expect(mockPhotos.dropPhoto).toHaveBeenCalledWith(kept);
});

test('a saved photo the phone lost becomes a refusal asking for a new one', async () => {
  mockOnline = false;
  await q.submit({ kind: 'dropoff', tripId: 't1', bookingId: 'b1', photo: { uri: 'file:///cache/x.jpg' } });
  mockPhotos.photoExists.mockReturnValue(false);

  mockOnline = true;
  await q.flush();
  expect(mockApi.dropoff).not.toHaveBeenCalled();
  const { pending, failures } = q.useOfflineQueue();
  expect(pending).toHaveLength(0);
  expect(failures[0]).toMatchObject({ photoLost: true });
});
