import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, inboxApi, type InboxNotification } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState, Spinner } from '../../components/account/AccountUI';
import { useTl } from '../../i18n';

type IconName = keyof typeof Ionicons.glyphMap;

const ICON: Record<string, IconName> = {
  REFUND: 'cash-outline',
  LOST_ITEM: 'briefcase-outline',
  DISCOUNT_REVIEWED: 'pricetag-outline',
  SUPPORT_REPLY: 'chatbubble-ellipses-outline',
  REWARD: 'gift-outline',
  ERRAND: 'bag-handle-outline',
};

function when(iso: string): string {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  const time = d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
  if (days < 1 && new Date().getDate() === d.getDate()) return `Today · ${time}`;
  if (days < 2) return `Yesterday · ${time}`;
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }) + ` · ${time}`;
}

/** Where tapping a notification goes, if anywhere. */
function target(n: InboxNotification): Href | null {
  if (n.data?.booking_id) return { pathname: '/booking/[id]', params: { id: n.data.booking_id } };
  if (n.type === 'LOST_ITEM') return '/me/help';
  if (n.type === 'SUPPORT_REPLY') return '/me/support';
  if (n.type === 'DISCOUNT_REVIEWED') return '/me/discount';
  if (n.type === 'REWARD' || n.type === 'ACHIEVEMENT') return '/me/rewards';
  return null;
}

/** The last 30 days of updates (refunds, lost items, discount checks, support replies) in one place. */
export function NotificationsScreen() {
  const tl = useTl();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const inbox = useQuery({ queryKey: ['inbox'], queryFn: inboxApi.list });
  const markRead = useMutation({
    mutationFn: inboxApi.markRead,
    // Keeps each item's dot until the next refresh, but clears the count on the Account tab.
    onSuccess: () => queryClient.setQueryData<{ unread: number; data: InboxNotification[] }>(['inbox'], (old) => (old ? { ...old, unread: 0 } : old)),
  });

  // Opening the inbox marks everything read; the dots stay until the next visit.
  const unread = inbox.data?.unread ?? 0;
  useEffect(() => {
    if (unread > 0) markRead.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);

  if (inbox.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <Spinner size="large" />
      </View>
    );
  }
  if (inbox.isError) {
    return (
      <View className="flex-1 bg-canvas">
        <EmptyState icon="cloud-offline-outline" title={tl('Couldn’t load your notifications')} body={authErrorMessage(inbox.error)} action={{ label: tl('Try again'), onPress: () => inbox.refetch() }} />
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-canvas"
      contentContainerClassName="gap-2 px-4 pt-4"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      data={inbox.data?.data ?? []}
      keyExtractor={(n) => n.id}
      onRefresh={() => inbox.refetch()}
      refreshing={inbox.isRefetching}
      renderItem={({ item }) => {
        const to = target(item);
        return (
          <Pressable
            onPress={to ? () => router.push(to) : undefined}
            disabled={!to}
            accessibilityRole={to ? 'button' : undefined}
            className="flex-row gap-3 rounded-2xl border border-line-soft bg-surface p-4 active:bg-surface-2"
          >
            <View className="size-10 items-center justify-center rounded-full bg-surface-3">
              <Ionicons name={ICON[item.type ?? ''] ?? 'notifications-outline'} size={18} className="text-ink" />
            </View>
            <View className="flex-1 gap-0.5">
              <View className="flex-row items-center gap-2">
                <Text className="flex-1 font-jakarta-bold text-[15px] text-ink">{item.title}</Text>
                {!item.read && <View className="size-2 rounded-full bg-gold" accessibilityLabel={tl('New')} />}
              </View>
              <Text className="font-jakarta text-[14px] leading-5 text-ink-3">{item.body}</Text>
              <Text className="mt-1 font-jakarta text-[12px] text-muted">{when(item.created_at)}</Text>
            </View>
          </Pressable>
        );
      }}
      ListEmptyComponent={<EmptyState icon="notifications-outline" title={tl('No notifications')} body={tl('Refunds, lost item updates, discount checks and support replies from the last 30 days show here.')} />}
      ListFooterComponent={(inbox.data?.data.length ?? 0) > 0 ? <Text className="py-3 text-center font-jakarta text-[12px] text-muted">{tl('Showing the last 30 days')}</Text> : undefined}
    />
  );
}
