import { driverApi, type DriverTripSummary } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { Text } from '@itrike/shared';

const STATUS_STYLE: Record<string, string> = {
  COMPLETED: 'bg-brand-emerald',
  IN_PROGRESS: 'bg-brand-sky',
  CANCELLED: 'bg-slate-500',
};

function TripRow({ trip }: { trip: DriverTripSummary }) {
  const fare = trip.bookings.filter((b) => b.status === 'COMPLETED').reduce((sum, b) => sum + b.fare, 0);
  const when = trip.completed_at ?? trip.started_at;

  return (
    <View className="rounded-2xl border border-white/10 bg-brand-navy p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-semibold text-white">{trip.trip_type === 'IRIDE' ? 'iRide' : 'weRide'}</Text>
        <Text className={`rounded-full px-2 py-0.5 text-xs font-semibold text-white ${STATUS_STYLE[trip.status] ?? 'bg-brand-amber'}`}>
          {trip.status.replace('_', ' ')}
        </Text>
      </View>
      <Text className="mt-1 text-sm text-slate-300">
        {trip.bookings.map((b) => b.passenger.name).join(', ') || 'No passengers'} · {when ? new Date(when).toLocaleString() : 'Not started'}
      </Text>
      <View className="mt-2 flex-row justify-between">
        <Text className="text-sm text-slate-400">Fares ₱{fare.toFixed(2)}</Text>
        {trip.commission !== null && <Text className="text-sm text-slate-400">Commission ₱{trip.commission.toFixed(2)}</Text>}
      </View>
    </View>
  );
}

/** The driver's recent trips. Passenger details are hidden 24 hours after a ride. */
export function TripsScreen() {
  const trips = useQuery({ queryKey: ['driver-trips'], queryFn: () => driverApi.trips() });

  if (trips.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-slate">
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-brand-slate"
      contentContainerClassName="gap-3 p-4"
      data={trips.data?.data ?? []}
      keyExtractor={(t) => t.id}
      renderItem={({ item }) => <TripRow trip={item} />}
      refreshControl={
        <RefreshControl
          refreshing={trips.isRefetching}
          onRefresh={() => {
            trips.refetch();
          }}
          tintColor="#F59E0B"
        />
      }
      ListEmptyComponent={
        <Text className="mt-8 text-center text-base text-slate-300">
          {trips.isError ? 'Could not load your trips. Pull down to retry.' : 'Your trips will show here.'}
        </Text>
      }
    />
  );
}
