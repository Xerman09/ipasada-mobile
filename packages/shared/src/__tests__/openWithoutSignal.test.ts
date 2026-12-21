/// <reference types="jest" />
// Opening the app: stays signed in without signal, and signs out when the server says so.
import { configureITrike } from '../config';
import { apiClient } from '../services/apiClient';
import { useAuthStore } from '../stores/authStore';

const mockKept = new Map<string, string>();

jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => mockKept.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => void mockKept.set(k, v),
  deleteItemAsync: async (k: string) => void mockKept.delete(k),
}));
jest.mock('expo-application', () => ({ nativeApplicationVersion: null }));
jest.mock('../services/deviceFingerprint', () => ({ getDeviceFingerprint: async () => 'phone' }));
jest.mock('../services/echo', () => ({ disconnectEcho: () => undefined }));
jest.mock('../services/queryClient', () => ({ queryClient: { clear: () => undefined } }));
jest.mock('../push/push', () => ({ forgetPush: async () => undefined, pushToken: () => null }));
jest.mock('../i18n', () => ({ sharedT: (k: string) => k }));

const TOKEN = 'itrike.rider.sanctum_token';
const SAVED = 'itrike.rider.saved_user';
const driver = { id: 'd1', full_name: 'Jun', phone_number: '+639170000000', role: 'DRIVER' as const, toda_id: 't1' };

const noSignal = async (config: unknown) => Promise.reject(Object.assign(new Error('Network Error'), { config }));
const answer = (status: number, data: unknown) => async (config: unknown) => {
  const response = { status, data, headers: {}, statusText: '', config };
  return status < 400 ? response : Promise.reject(Object.assign(new Error(String(status)), { response, config }));
};
const server = (adapter: unknown) => (apiClient.defaults.adapter = adapter as typeof apiClient.defaults.adapter);
const settle = () => new Promise((r) => setTimeout(r, 0));

/** The app is closed and opened again: only what was saved on the phone is left. */
const reopen = () => useAuthStore.setState({ user: null, isHydrated: false });

beforeEach(() => {
  configureITrike({ app: 'rider', allowedRole: 'DRIVER', apiUrl: 'http://x', reverb: { key: '', host: '', port: 1, scheme: 'http' } });
  mockKept.clear();
  reopen();
});

test('someone who signed in stays signed in when opened without signal', async () => {
  await useAuthStore.getState().setSession('tok', driver);
  await settle();
  reopen();
  server(noSignal);
  await useAuthStore.getState().hydrate();
  expect(useAuthStore.getState()).toMatchObject({ isHydrated: true, user: driver });
  expect(mockKept.get(TOKEN)).toBe('tok');
});

test('it opens before the server answers, then takes the newer details and saves only what it needs', async () => {
  mockKept.set(TOKEN, 'tok').set(SAVED, JSON.stringify(driver));
  let reply: () => void = () => undefined;
  const wait = new Promise<void>((r) => (reply = r));
  server(async (config: unknown) => {
    await wait;
    return answer(200, { ...driver, full_name: 'Jun Reyes', birth_date: '1990-01-01', driver_profile: { verification_status: 'APPROVED' } })(config);
  });
  const done = useAuthStore.getState().hydrate();
  await settle();
  expect(useAuthStore.getState()).toMatchObject({ isHydrated: true, user: { full_name: 'Jun' } });
  reply();
  await done;
  await settle();
  expect(JSON.parse(mockKept.get(SAVED)!)).toEqual({ ...driver, full_name: 'Jun Reyes', driver_status: 'APPROVED' });
});

test('a session the server ended signs out and leaves nothing on the phone', async () => {
  mockKept.set(TOKEN, 'tok').set(SAVED, JSON.stringify(driver));
  server(answer(401, {}));
  await useAuthStore.getState().hydrate();
  expect(useAuthStore.getState()).toMatchObject({ isHydrated: true, user: null });
  expect(mockKept.size).toBe(0);
});

test('a server fault does not sign anyone out', async () => {
  mockKept.set(TOKEN, 'tok').set(SAVED, JSON.stringify(driver));
  server(answer(503, {}));
  await useAuthStore.getState().hydrate();
  expect(useAuthStore.getState().user).toMatchObject(driver);
});

test('signing out while the check is on its way stays signed out', async () => {
  mockKept.set(TOKEN, 'tok').set(SAVED, JSON.stringify(driver));
  let reply: () => void = () => undefined;
  const wait = new Promise<void>((r) => (reply = r));
  server(async (config: { url?: string }) => {
    if (config.url === '/auth/me') await wait;
    return answer(200, driver)(config);
  });
  const done = useAuthStore.getState().hydrate();
  await settle();
  await useAuthStore.getState().signOut();
  reply();
  await done;
  await settle();
  expect(useAuthStore.getState().user).toBeNull();
  expect(mockKept.size).toBe(0);
});

test('nothing saved, a broken copy or the wrong kind of account asks for sign-in', async () => {
  server(noSignal);
  for (const saved of [null, '{oops', JSON.stringify({ ...driver, role: 'PASSENGER' })]) {
    mockKept.clear();
    mockKept.set(TOKEN, 'tok');
    if (saved) mockKept.set(SAVED, saved);
    reopen();
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState()).toMatchObject({ isHydrated: true, user: null });
  }
});
