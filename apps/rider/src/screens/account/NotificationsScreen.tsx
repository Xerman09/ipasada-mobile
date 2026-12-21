import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, inboxApi, type InboxNotification } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

import { Empty, Page, Pill } from '../../components/account/RiderUI';
import { useT, useTl } from '../../i18n';

type IconName = keyof typeof Ionicons.glyphMap;

const ICON: Record<string, IconName> = {
  WALLET_ADJUSTMENT: 'wallet-outline',
  LOST_ITEM: 'briefcase-outline',
  SUPPORT_REPLY: 'chatbubble-ellipses-outline',
  CONDUCT: 'shield-outline',
  INCENTIVE: 'trophy-outline',
  VEHICLE_CARE: 'construct-outline',
};

/** "Today · 3:40 PM", "Yesterday · …" or "Nov 28 · …". */
function whenLabel(iso: string, today: string, yesterday: string): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
  const now = new Date();
  const before = new Date(now);
  before.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return `${today} · ${time}`;
  if (d.toDateString() === before.toDateString()) return `${yesterday} · ${time}`;
  return `${d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} · ${time}`;
}

/** Where tapping a notification goes, if anywhere. */
function target(n: InboxNotification): Href | null {
  if (n.type === 'WALLET_ADJUSTMENT') return '/me/wallet';
  if (n.type === 'LOST_ITEM') return '/me/lost-items';
  if (n.type === 'SUPPORT_REPLY') return '/me/support';
  if (n.type === 'INCENTIVE' || n.type === 'ACHIEVEMENT') return '/me/bonuses';
  if (n.type === 'VEHICLE_CARE') return '/me/vehicle-care';
  if (n.type?.startsWith('CONDUCT')) return '/me/conduct';
  if (n.type?.includes('DOCUMENT') || n.type?.includes('RENEWAL')) return '/me/documents';
  return null;
}

/** The last 30 days of updates for the driver (GET /me/notifications). Opening it marks all read. */
export function NotificationsScreen() {
  const tl = useTl();
  const t = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const inbox = useQuery({ queryKey: ['inbox'], queryFn: inboxApi.list });
  const markRead = useMutation({
    mutationFn: inboxApi.markRead,
    onSuccess: () => queryClient.setQueryData<{ unread: number; data: InboxNotification[] }>(['inbox'], (old) => (old ? { ...old, unread: 0 } : old)),
  });
  const unread = inbox.data?.unread ?? 0;
  useEffect(() => {
    if (unread > 0) markRead.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);

  const when = (iso: string) => whenLabel(iso, t('common.today'), t('common.yesterday'));

  if (inbox.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  if (inbox.isError) {
    return (
      <Page>
        <Empty icon="cloud-offline-outline" title={t('inbox.error')} body={authErrorMessage(inbox.error)} />
        <Pill label={t('common.retry')} variant="secondary" onPress={() => inbox.refetch()} />
      </Page>
    );
  }

  const list = inbox.data?.data ?? [];
  return (
    <Page>
      {list.length === 0 ? (
        <Empty icon="notifications-outline" title={t('inbox.title.empty')} body={t('inbox.body.empty')} />
      ) : (
        <View className="gap-2">
          {list.map((n) => {
            const to = target(n);
            return (
              <Pressable
                key={n.id}
                onPress={to ? () => router.push(to) : undefined}
                disabled={!to}
                accessibilityRole={to ? 'button' : undefined}
                className="flex-row gap-3 rounded-2xl border border-ink/10 bg-surface p-4 active:bg-ink/5"
              >
                <View className="items-center justify-center rounded-full" style={{ width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <Ionicons name={ICON[n.type ?? ''] ?? 'notifications-outline'} size={18} className="text-amber-600 dark:text-brand-amber" />
                </View>
                <View className="flex-1 gap-0.5">
                  <View className="flex-row items-center gap-2">
                    <Text className="flex-1 font-jakarta-bold text-[15px] text-ink">{n.title}</Text>
                    {!n.read && <View className="rounded-full bg-brand-amber" style={{ width: 8, height: 8 }} accessibilityLabel={tl('New')} />}
                  </View>
                  <Text className="font-jakarta text-[14px] leading-5 text-ink-2">{n.body}</Text>
                  <Text className="mt-1 font-jakarta text-[12px] text-faint">{when(n.created_at)}</Text>
                </View>
              </Pressable>
            );
          })}
          <Text className="py-2 text-center font-jakarta text-[12px] text-faint">{t('inbox.footer')}</Text>
        </View>
      )}
    </Page>
  );
}
