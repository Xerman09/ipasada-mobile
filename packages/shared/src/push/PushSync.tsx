import { type Href, usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { getConfig } from '../config';
import { queryClient } from '../services/queryClient';
import { tokenStorage } from '../services/tokenStorage';
import { useAuthStore } from '../stores/authStore';
import { askForPush, clearOldOffers, forgetPush, notifications, registerPush, setPushPath } from './push';
import { readPush, resumeKeys, staleKeys, tapRoute } from './route';

type Tap = import('expo-notifications').NotificationResponse;

const refresh = (keys: string[]) => keys.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));

/**
 * Mount once, beside the navigator. Registers this phone for the signed-in account, opens the
 * right screen when a notification is tapped (also when the tap started the app), and catches up
 * on the ride when the app comes back. `ask` shows Android's question by itself, one time.
 */
export function PushSync({ ask = false }: { ask?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const { app } = getConfig();

  useEffect(() => setPushPath(path), [path]);

  useEffect(() => {
    if (!userId) {
      // Finishes an earlier sign-out that had no signal. A saved session only means we are offline now.
      void tokenStorage.get().then((session) => (session ? undefined : forgetPush()));
      return;
    }
    void (ask ? askForPush(userId, { once: true }) : registerPush(userId));
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      refresh(resumeKeys(app));
      void registerPush(userId); // also notices the permission changed in Android's settings
      void clearOldOffers();
    });
    return () => sub.remove();
  }, [userId, ask, app]);

  useEffect(() => {
    const N = notifications();
    if (!N || !userId) return;
    const open = (tap: Tap | null) => {
      if (!tap) return;
      N.clearLastNotificationResponse(); // one tap opens one screen
      const data = readPush(tap.notification.request.content.data);
      if (!data) return;
      refresh(staleKeys(app, data.type));
      const to = tapRoute(app, data);
      if (to) router.navigate(to as Href);
    };
    open(N.getLastNotificationResponse()); // the tap that started the app
    const subs = [
      N.addNotificationResponseReceivedListener(open),
      N.addNotificationReceivedListener((n) => {
        const data = readPush(n.request.content.data);
        if (data) refresh(staleKeys(app, data.type));
      }),
      N.addPushTokenListener(() => void registerPush(userId)),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [userId, app, router]);

  return null;
}
