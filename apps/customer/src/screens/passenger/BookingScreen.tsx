import Ionicons from '@expo/vector-icons/Ionicons';
import { askForPush, authErrorMessage, ErrorBox, LiveBadge, passengerApi, PrimaryButton, PushOffCard, useAuthStore, useChannel, useSharedT, useTheme, Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { AdCard } from '../../ads/AdCard';
import { ConfirmSheet } from '../../components/account/AccountUI';
import { BoardingPinCard } from '../../components/BoardingPinCard';
import { ErrandStatusCard } from '../../components/ErrandStatusCard';
import { ItemRefundCard } from '../../components/ItemRefundCard';
import { RatingModal } from '../../components/RatingModal';
import { PasadaDash } from '../../game/PasadaDash';
import { useGameStore } from '../../game/store';
import { buzzRideFound, isSearching } from '../../game/waiting';
import { type StringKey, useT, useTl } from '../../i18n';
import { ActiveTripScreen } from './ActiveTripScreen';

/** Phase 27: what the passenger asked help with, as shown back to them. */
const HELP_LABEL: Record<string, StringKey> = { WHEELCHAIR: 'help.wheelchair', SENIOR: 'help.senior', BAGGAGE: 'fare.help.baggage' };

const LIVE_STATUSES = ['PENDING', 'ACCEPTED', 'BOARDED'];

/**
 * After booking: finding a driver (with the boarding PIN), then the live trip
 * (ActiveTripScreen), then the trip summary and rating. Updates come over Reverb
 * (BookingDispatchUpdated, TripStatusChanged), with polling as a fallback.
 */
export function BookingScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const t = useT();
  const tl = useTl();
  const user = useAuthStore((s) => s.user)!;
  const queryClient = useQueryClient();
  // Opens by itself once the ride is completed and not yet rated; "Skip" closes it.
  const [ratingOpen, setRatingOpen] = useState(true);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const cancel = useMutation({
    mutationFn: () => passengerApi.cancel(id),
    onSuccess: () => {
      setConfirmCancel(false);
      queryClient.invalidateQueries({ queryKey: ['booking', id] });
      queryClient.invalidateQueries({ queryKey: ['ride-history'] });
    },
    onError: (e) => {
      setConfirmCancel(false);
      setCancelError(authErrorMessage(e));
      queryClient.invalidateQueries({ queryKey: ['booking', id] });
    },
  });

  const tr = useSharedT();
  const query = useQuery({
    queryKey: ['booking', id],
    queryFn: () => passengerApi.booking(id),
    refetchInterval: (q) => (LIVE_STATUSES.includes(q.state.data?.booking.status ?? 'PENDING') ? 5000 : false),
  });

  useChannel<{ booking_id: string }>(`App.Models.User.${user.id}`, 'BookingDispatchUpdated', (e) => {
    if (e.booking_id === id) queryClient.invalidateQueries({ queryKey: ['booking', id] });
  });

  // The moment notifications matter: the ride is booked and the phone may go in a pocket.
  const waiting = query.data?.booking.status === 'PENDING';
  useEffect(() => {
    if (waiting) void askForPush(user.id, { once: true });
  }, [waiting, user.id]);

  // Phase 47: the game covers this screen only while there is no driver. It is drawn here, not as a
  // screen of its own, so it cannot stay open once this ride moves on.
  const gameOn = useGameStore((s) => s.on);
  const [game, setGame] = useState<'closed' | 'open' | 'found'>('closed');
  const searching = isSearching(query.data);
  if (game === 'open' && query.data && !searching) setGame('found');
  useEffect(() => {
    if (game === 'found') buzzRideFound();
  }, [game]);

  if (query.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (!query.data) {
    return (
      <View className="flex-1 gap-4 bg-canvas p-5">
        <ErrorBox message={authErrorMessage(query.error)} />
        <PrimaryButton tone="emerald" label={t('common.tryAgain')} onPress={() => query.refetch()} />
      </View>
    );
  }

  const { booking, dispatch, trip } = query.data;
  if (trip && (booking.status === 'ACCEPTED' || booking.status === 'BOARDED')) {
    return <ActiveTripScreen booking={booking} trip={trip} safety={query.data.safety} payment={query.data.payment} />;
  }

  const driver = dispatch.driver;
  const ride = booking.errand ? (booking.errand.kind === 'PABILI' ? 'Pabili' : 'Padala') : booking.trip_type === 'IRIDE' ? 'iRide' : 'weRide';

  let title: string;
  let body: string;
  if (booking.status === 'CANCELLED') {
    title = cancel.isSuccess ? t('booking.cancelled.mine') : t('booking.cancelled.title');
    body = cancel.isSuccess ? t('booking.cancelled.mineBody') : t('booking.cancelled.body');
  } else if (booking.status === 'BOARDED') {
    title = t('booking.onTheWay');
    body = t('booking.onTheWay.body');
  } else if (booking.status === 'COMPLETED') {
    title = t('booking.done');
    body = t('booking.done.body');
  } else if (driver) {
    title = t('booking.coming', { name: driver.full_name?.split(' ')[0] ?? t('booking.yourDriver') });
    body = [
      t('booking.tricycle', { plate: driver.plate_number ?? '' }),
      dispatch.passengers_on_trip && dispatch.passengers_on_trip > 1 ? t('booking.passengers', { n: dispatch.passengers_on_trip }) : null,
    ]
      .filter(Boolean)
      .join(' · ');
  } else {
    title = t('booking.finding');
    body = dispatch.mode === 'OFFER_SENT' ? t('booking.finding.offer') : dispatch.waiting_for_help ? t('booking.finding.wheelchair') : t('booking.finding.asking');
  }

  const showPin = booking.status === 'PENDING' || booking.status === 'ACCEPTED';

  if (game === 'open' && searching) return <PasadaDash onClose={() => setGame('closed')} />;

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-4 p-5">
      <View className="flex-row justify-end">
        <LiveBadge />
      </View>
      <View className="gap-2 rounded-2xl border border-line bg-surface p-4" accessibilityLiveRegion="polite">
        <View className="flex-row items-center gap-3">
          {searching && <ActivityIndicator color={colors.primary} />}
          <Text className="flex-1 text-xl font-semibold text-ink">{title}</Text>
        </View>
        <Text className="text-sm text-ink-3">{body}</Text>
      </View>

      {waiting && <PushOffCard body={tr('push.off.ride')} />}

      {/* Phase 24: an errand has no boarding PIN; the driver takes photos instead. */}
      {booking.errand ? <ErrandStatusCard errand={booking.errand} /> : showPin && <BoardingPinCard pin={booking.boarding_pin} />}
      {booking.errand && <ItemRefundCard bookingId={booking.id} errand={booking.errand} />}

      {searching && gameOn && (
        <Pressable onPress={() => setGame('open')} accessibilityRole="button" className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-4 active:bg-surface-2">
          <View className="size-10 items-center justify-center rounded-full bg-surface-3">
            <Ionicons name="game-controller-outline" size={20} className="text-primary" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-ink">{tl('Play while you wait')}</Text>
            <Text className="text-sm text-ink-3">{tl('The game closes by itself when a driver is found.')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} className="text-faint" />
        </Pressable>
      )}

      {searching && <AdCard placement="SEARCHING" />}

      {searching && (
        <Pressable
          onPress={() => {
            setCancelError(null);
            setConfirmCancel(true);
          }}
          accessibilityRole="button"
          className="items-center rounded-xl border border-line-strong py-3 active:bg-surface-3"
        >
          <Text className="text-base font-semibold text-brand-crimson dark:text-red-400">{t('booking.cancel')}</Text>
        </Pressable>
      )}
      {cancelError && <Text className="text-center text-sm text-brand-crimson dark:text-red-400">{cancelError}</Text>}

      <View className="gap-1.5 rounded-2xl border border-line bg-surface p-4">
        <View className="flex-row justify-between">
          <Text className="text-sm text-ink-3">{t('booking.fare', { ride })}</Text>
          <Text className="text-sm font-semibold text-ink">₱{booking.calculated_fare.toFixed(2)}</Text>
        </View>
        {booking.discount_amount_applied > 0 && (
          <Text className="text-xs text-brand-emerald">
            {t('booking.discount', { type: booking.discount_type ?? '', amount: booking.discount_amount_applied.toFixed(2) })}
          </Text>
        )}
        {(booking.passenger_count ?? 1) > 1 && <Text className="text-xs text-muted">{t('fare.people.n', { n: booking.passenger_count! })}</Text>}
        {(booking.assistance?.length ?? 0) > 0 ? (
          <Text className="text-xs text-muted">{t('booking.help', { help: booking.assistance!.map((a) => t(HELP_LABEL[a] ?? 'fare.help.baggage')).join(', ') })}</Text>
        ) : (
          booking.has_baggage && <Text className="text-xs text-muted">{t('booking.bags')}</Text>
        )}
        {booking.errand && booking.errand.errand_fee > 0 && (
          <Text className="text-xs text-muted">{t('booking.errandFee', { fee: booking.errand.errand_fee.toFixed(2) })}</Text>
        )}
      </View>

      {booking.status === 'COMPLETED' &&
        (booking.rating ? (
          <Text className="text-center text-sm text-ink-3">
            {t('booking.rated', { stars: '★'.repeat(booking.rating) + '☆'.repeat(5 - booking.rating) })}
          </Text>
        ) : (
          <PrimaryButton tone="emerald" label={t('booking.rate')} onPress={() => setRatingOpen(true)} />
        ))}

      {booking.status === 'COMPLETED' && (!!booking.rating || !ratingOpen) && <AdCard placement="TRIP_DONE" />}

      {(booking.status === 'CANCELLED' || booking.status === 'COMPLETED') && (
        <Pressable onPress={() => router.dismissTo('/')} accessibilityRole="button" className="items-center rounded-xl border border-line-strong py-3">
          <Text className="text-base font-semibold text-ink">{t('booking.backToMap')}</Text>
        </Pressable>
      )}

      <ConfirmSheet
        visible={confirmCancel}
        title={t('booking.cancel.title')}
        body={t('booking.cancel.body')}
        confirmLabel={t('booking.cancel')}
        cancelLabel={t('booking.keepLooking')}
        destructive
        busy={cancel.isPending}
        onConfirm={() => cancel.mutate()}
        onCancel={() => setConfirmCancel(false)}
      />

      {booking.status === 'COMPLETED' && !booking.rating && (
        <RatingModal bookingId={booking.id} driverName={trip?.driver.first_name ?? null} visible={ratingOpen} onClose={() => setRatingOpen(false)} />
      )}
    </ScrollView>
  );
}
