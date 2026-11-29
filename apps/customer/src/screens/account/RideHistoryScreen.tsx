import { useRouter } from 'expo-router';

import { AccountPage, EmptyState } from '../../components/account/AccountUI';

/** Needs GET /passenger/bookings (a paginated list); only single bookings can be loaded today. */
export function RideHistoryScreen() {
  const router = useRouter();
  return (
    <AccountPage>
      <EmptyState
        icon="time-outline"
        title="Ride history is coming soon"
        body="Soon you’ll see your past rides here, with fares, routes and receipts. Your current ride is always on the Ride tab."
        action={{ label: 'Book a ride', onPress: () => router.navigate('/') }}
      />
    </AccountPage>
  );
}
