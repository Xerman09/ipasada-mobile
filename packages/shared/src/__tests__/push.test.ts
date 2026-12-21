/// <reference types="jest" />
// Registering this phone for notifications, asking for permission, and letting go at sign-out.
import { apiClient } from '../services/apiClient';
import { askForPush, clearOldOffers, forgetPush, pushToken, registerPush, usePushStore } from '../push/push';

const mockCalls: string[] = [];
let mockPermission = { granted: true, canAskAgain: true };
let mockFile: string | null = null;
let mockUnregister: () => Promise<void> = async () => undefined;
let mockTokenNumber = 1;

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { push: true } }, executionEnvironment: 'bare' },
  ExecutionEnvironment: { StoreClient: 'storeClient' },
}));
jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  Linking: { openSettings: async () => void mockCalls.push('settings') },
}));
jest.mock('expo-file-system', () => ({
  Paths: { document: '' },
  File: class {
    get exists() {
      return mockFile !== null;
    }
    textSync() {
      return mockFile;
    }
    write(text: string) {
      mockFile = text;
    }
  },
}));
jest.mock('../config', () => ({ getConfig: () => ({ app: 'rider' }) }));
jest.mock('../services/apiClient', () => ({ apiClient: { post: jest.fn() } }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  setNotificationHandler: () => undefined,
  setNotificationChannelAsync: async (id: string) => void mockCalls.push(`channel ${id}`),
  getPermissionsAsync: async () => mockPermission,
  requestPermissionsAsync: async () => void mockCalls.push('ask'),
  getDevicePushTokenAsync: async () => ({ data: `token-${mockTokenNumber}` }),
  unregisterForNotificationsAsync: () => mockUnregister(),
  clearLastNotificationResponse: () => undefined,
  dismissAllNotificationsAsync: async () => undefined,
  getPresentedNotificationsAsync: async () =>
    ['expo-notifications://foreign_notifications?tag=ride-offer&id=0', 'expo-notifications://foreign_notifications?tag=ride-1&id=0'].map((identifier) => ({ request: { identifier } })),
  dismissNotificationAsync: async (id: string) => void mockCalls.push(`dismiss ${id}`),
}));

const post = apiClient.post as jest.Mock;

beforeEach(async () => {
  mockUnregister = async () => undefined;
  await forgetPush();
  mockCalls.length = 0;
  mockFile = null;
  mockTokenNumber = 1;
  mockPermission = { granted: true, canAskAgain: true };
  post.mockReset().mockResolvedValue({});
});

test('the channels exist before the question, as Android needs', async () => {
  jest.resetModules();
  const fresh = require('../push/push') as typeof import('../push/push');
  mockPermission = { granted: false, canAskAgain: true };
  await fresh.askForPush('ana');
  expect(mockCalls).toEqual(['channel offers', 'channel rides', 'channel updates', 'ask']);
});

test('the token is sent once per account, and again after a failure', async () => {
  post.mockRejectedValueOnce(new Error('no signal'));
  await registerPush('ana');
  expect(pushToken()).toBeNull();
  await registerPush('ana');
  await registerPush('ana');
  expect(post).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenLastCalledWith('/auth/fcm-token', { fcm_token: 'token-1' });
  expect(pushToken()).toBe('token-1');
});

test('nothing is sent without permission, and the app knows it is off', async () => {
  mockPermission = { granted: false, canAskAgain: false };
  await registerPush('ana');
  expect(post).not.toHaveBeenCalled();
  expect(usePushStore.getState()).toEqual({ allowed: false, canAsk: false });
});

test('the app asks by itself only once; a tap asks again, or opens the settings', async () => {
  mockPermission = { granted: false, canAskAgain: true };
  await askForPush('ana', { once: true });
  await askForPush('ana', { once: true });
  expect(mockCalls.filter((c) => c === 'ask')).toHaveLength(1);
  await askForPush('ana');
  expect(mockCalls.filter((c) => c === 'ask')).toHaveLength(2);
  mockPermission = { granted: false, canAskAgain: false };
  await askForPush('ana');
  expect(mockCalls).toContain('settings');
});

test('the next account waits until the last one is let go, then gets a new token', async () => {
  await registerPush('ana');
  let done = () => undefined as void;
  mockUnregister = () => new Promise((resolve) => (done = resolve));
  const leaving = forgetPush();
  expect(pushToken()).toBeNull();
  const next = registerPush('ben');
  await new Promise((r) => setTimeout(r, 20));
  expect(post).toHaveBeenCalledTimes(1);
  mockTokenNumber = 2;
  done();
  await Promise.all([leaving, next]);
  expect(post).toHaveBeenLastCalledWith('/auth/fcm-token', { fcm_token: 'token-2' });
});

test('a sign-out without signal is finished later', async () => {
  await registerPush('ana');
  mockUnregister = async () => {
    throw new Error('no signal');
  };
  await forgetPush();
  let cancelled = 0;
  mockUnregister = async () => void cancelled++;
  await forgetPush();
  await forgetPush();
  expect(cancelled).toBe(1);
});

test('only old ride offers are cleared from the tray', async () => {
  await clearOldOffers();
  expect(mockCalls).toEqual(['dismiss expo-notifications://foreign_notifications?tag=ride-offer&id=0']);
});
