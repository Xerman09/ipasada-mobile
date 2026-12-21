import Constants, { ExecutionEnvironment } from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { Linking, Platform } from 'react-native';
import { create } from 'zustand';

import { getConfig } from '../config';
import { sharedT } from '../i18n';
import { apiClient } from '../services/apiClient';
import { readPush, showWhileOpen } from './route';

/**
 * Notifications that arrive with the app closed. Android only: the server sends through Firebase
 * (FCM), and an iPhone needs Apple's keys added to it first. A build without a Firebase file
 * (scripts/push-config.js), Expo Go and the web preview never ask and never register.
 */
const enabled =
  Platform.OS === 'android' && Constants.expoConfig?.extra?.push === true && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

/** Loaded only where it works: just importing it fails in Expo Go. */
export function notifications(): typeof import('expo-notifications') | null {
  return enabled ? (require('expo-notifications') as typeof import('expo-notifications')) : null;
}

interface PushState {
  /** Null: this build has no push, or the phone has not answered yet. */
  allowed: boolean | null;
  /** False once Android stops showing the question: only its settings can turn it on. */
  canAsk: boolean;
}

export const usePushStore = create<PushState>(() => ({ allowed: null, canAsk: true }));

/** Kept on the phone: whether we asked by ourselves, and whether an account's pushes come here. */
interface Saved {
  asked?: boolean;
  registered?: boolean;
}
const file = () => new File(Paths.document, `itrike.${getConfig().app}.push.json`);
function saved(): Saved {
  try {
    return file().exists ? (JSON.parse(file().textSync()) as Saved) : {};
  } catch {
    return {};
  }
}
function save(change: Saved) {
  try {
    file().write(JSON.stringify({ ...saved(), ...change }));
  } catch {
    // No space: at worst the question is asked once more.
  }
}

/** The token the server has, and for whom. */
let registered: { token: string; userId: string } | null = null;
/** Who is signed in now. A slow registration must not finish for someone who has signed out. */
let current: string | null = null;
/** The screen on top, so a notification does not repeat what it already shows. */
let path = '/';
export const setPushPath = (p: string) => {
  path = p;
};

/** The last sign-out's clean-up. Registering waits for it, or it could cancel the next account's token. */
let forgetting: Promise<void> = Promise.resolve();

let ready: Promise<void> | null = null;
/** The channels the server names (PushNotificationService). Android asks for permission only once one exists. */
function setUp(N: typeof import('expo-notifications')): Promise<void> {
  ready ??= (async () => {
    N.setNotificationHandler({
      handleNotification: async (n) => {
        const show = showWhileOpen(readPush(n.request.content.data), path);
        return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
      },
    });
    const { AndroidImportance: Importance, AndroidNotificationVisibility: Visible } = N;
    if (getConfig().app === 'rider') {
      await N.setNotificationChannelAsync('offers', {
        name: sharedT('push.channel.offers'),
        importance: Importance.MAX,
        vibrationPattern: [0, 400, 200, 400, 200, 400],
        lockscreenVisibility: Visible.PUBLIC,
      });
    }
    await N.setNotificationChannelAsync('rides', { name: sharedT('push.channel.rides'), importance: Importance.HIGH });
    await N.setNotificationChannelAsync('updates', { name: sharedT('push.channel.updates'), importance: Importance.DEFAULT });
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** Reads the permission and, when it is on, tells the server this phone's token. Safe to repeat. */
export async function registerPush(userId: string): Promise<void> {
  const N = notifications();
  if (!N) return;
  current = userId;
  try {
    await setUp(N);
    const now = await N.getPermissionsAsync();
    usePushStore.setState({ allowed: now.granted, canAsk: now.canAskAgain });
    if (!now.granted) return;
    await forgetting;
    const token = String((await N.getDevicePushTokenAsync()).data);
    if (current !== userId || (registered?.token === token && registered.userId === userId)) return;
    save({ registered: true }); // before the call: it may reach the server and still fail here
    await apiClient.post('/auth/fcm-token', { fcm_token: token });
    if (current === userId) registered = { token, userId };
  } catch {
    // No signal or no Google Play services: tried again when the app is next opened.
  }
}

/** Asks for permission. `once` for a question the person did not tap for: shown a single time, ever. */
export async function askForPush(userId: string, { once = false } = {}): Promise<void> {
  const N = notifications();
  if (!N) return;
  try {
    await setUp(N);
    const now = await N.getPermissionsAsync();
    if (!now.granted) {
      if (!once && !now.canAskAgain) {
        await Linking.openSettings();
        return;
      }
      if (now.canAskAgain && !(once && saved().asked)) {
        save({ asked: true });
        await N.requestPermissionsAsync();
      }
    }
  } catch {
    // registerPush still notes what the phone allows.
  }
  await registerPush(userId);
}

/** This phone's token, for signing out: the server then stops sending to it. */
export const pushToken = (): string | null => registered?.token ?? null;

/**
 * Signed out: cancels the token with Google too, so the last account's messages stop even when the
 * server could not be told. Without signal it stays marked and is tried again on the next open.
 */
export function forgetPush(): Promise<void> {
  registered = null;
  current = null;
  forgetting = forgetting.then(cancelToken);
  return forgetting;
}

async function cancelToken(): Promise<void> {
  const N = notifications();
  if (!N || !saved().registered) return;
  try {
    N.clearLastNotificationResponse();
    await N.dismissAllNotificationsAsync();
    await N.unregisterForNotificationsAsync();
    save({ registered: false });
  } catch {
    // Tried again on the next open.
  }
}

/** A ride offer left in the tray is over as soon as the app is open: the pop-up shows the real one. */
export async function clearOldOffers(): Promise<void> {
  const N = notifications();
  if (!N) return;
  try {
    const shown = await N.getPresentedNotificationsAsync();
    // Android names a notification Firebase showed by its tag (RidePushService: "ride-offer").
    await Promise.all(shown.filter((n) => n.request.identifier.includes('tag=ride-offer')).map((n) => N.dismissNotificationAsync(n.request.identifier)));
  } catch {
    // Only tidying up.
  }
}
