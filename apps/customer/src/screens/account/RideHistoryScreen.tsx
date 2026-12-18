import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, passengerApi, type RideHistoryItem } from '@itrike/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { Text, useTheme } from '@itrike/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, EmptyState, PillButton } from '../../components/account/AccountUI';
import { msg, useTl } from '../../i18n';

const STATUS: Record<RideHistoryItem['status'], { label: string; tone: 'neutral' | 'amber' | 'emerald' | 'crimson' | 'sky' }> = {
  PENDING: { label: msg('Finding a driver'), tone: 'amber' },
  ACCEPTED: { label: msg('Driver on the way'), tone: 'sky' },
  BOARDED: { label: msg('On the ride'), tone: 'sky' },
  COMPLETED: { label: msg('Completed'), tone: 'emerald' },
  CANCELLED: { label: msg('Cancelled'), tone: 'neutral' },
  NO_SHOW: { label: msg('Missed pickup'), tone: 'crimson' },
};

const peso = (n: number) => `₱${n.toFixed(2).replace(/\.00$/, '')}`;

function when(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) + ' · ' + d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

function RideRow({ ride, onPress }: { ride: RideHistoryItem; onPress: () => void }) {
  const tl = useTl();
  const status = STATUS[ride.status];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="gap-3 rounded-2xl border border-line-soft bg-surface p-4 active:bg-surface-2">
      <View className="flex-row items-center justify-between">
        <Text className="font-jakarta-medium text-[13px] text-muted">{when(ride.created_at)}</Text>
        <Text className="font-jakarta-extrabold text-[16px] text-ink">{peso(ride.fare)}</Text>
      </View>
      <View className="gap-1.5">
        <View className="flex-row items-center gap-2.5">
          <View className="rounded-full bg-primary-dot" style={{ width: 8, height: 8 }} />
          <Text className="flex-1 font-jakarta text-[14px] text-ink-3" numberOfLines={1}>
            {ride.pickup.address ?? tl('Pickup point')}
          </Text>
        </View>
        <View className="flex-row items-center gap-2.5">
          <View className="rounded-full bg-gold" style={{ width: 8, height: 8 }} />
          <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink" numberOfLines={1}>
            {ride.dropoff.address ?? tl('Pinned drop-off')}
          </Text>
        </View>
      </View>
      <View className="flex-row flex-wrap items-center gap-2">
        <Badge label={status.label} tone={status.tone} />
        <Badge label={ride.trip_type === 'IRIDE' ? 'iRide' : 'weRide'} />
        {ride.refund && <Badge label={tl('Refunded {amount}', { amount: peso(ride.refund.amount) })} tone="emerald" icon="cash-outline" />}
        {ride.errand?.item_refund && (
          <Badge
            label={tl('Item refund: {status}', { status: ride.errand.item_refund.status_label })}
            tone={ride.errand.item_refund.status === 'REFUNDED' ? 'emerald' : ride.errand.item_refund.status === 'DECLINED' ? 'crimson' : 'amber'}
            icon="bag-handle-outline"
          />
        )}
        {ride.driver?.first_name && (
          <Text className="font-jakarta text-[13px] text-muted">
            {ride.driver.first_name}
            {ride.driver.plate_number ? ` · ${ride.driver.plate_number}` : ''}
          </Text>
        )}
        {ride.rating ? (
          <View className="ml-auto flex-row items-center gap-1">
            <Ionicons name="star" size={13} color="#D97707" />
            <Text className="font-jakarta-semibold text-[13px] text-ink">{ride.rating}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** GET /passenger/bookings, 20 at a time; tapping a ride opens it (live view, rating). */
export function RideHistoryScreen() {
  const tl = useTl();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const rides = useInfiniteQuery({
    queryKey: ['ride-history'],
    queryFn: ({ pageParam }) => passengerApi.history(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  });

  if (rides.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (rides.isError) {
    return (
      <View className="flex-1 bg-canvas">
        <EmptyState icon="cloud-offline-outline" title={tl('Couldn’t load your rides')} body={authErrorMessage(rides.error)} action={{ label: tl('Try again'), onPress: () => rides.refetch() }} />
      </View>
    );
  }

  const items = rides.data?.pages.flatMap((p) => p.data) ?? [];
  return (
    <FlatList
      className="flex-1 bg-canvas"
      contentContainerClassName="gap-3 px-4 pt-4"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      data={items}
      keyExtractor={(r) => r.id}
      renderItem={({ item }) => <RideRow ride={item} onPress={() => router.push({ pathname: '/booking/[id]', params: { id: item.id } })} />}
      onRefresh={() => rides.refetch()}
      refreshing={rides.isRefetching && !rides.isFetchingNextPage}
      onEndReached={() => rides.hasNextPage && !rides.isFetchingNextPage && rides.fetchNextPage()}
      onEndReachedThreshold={0.4}
      ListEmptyComponent={
        <EmptyState
          icon="time-outline"
          title={tl('No rides yet')}
          body={tl('Your trips will show here, with fares, routes and your ratings.')}
          action={{ label: tl('Book a ride'), onPress: () => router.navigate('/') }}
        />
      }
      ListFooterComponent={
        rides.isFetchingNextPage ? (
          <ActivityIndicator className="py-4" color={colors.primary} />
        ) : rides.hasNextPage ? (
          <PillButton label={tl('Show more')} variant="secondary" onPress={() => rides.fetchNextPage()} />
        ) : undefined
      }
    />
  );
}
