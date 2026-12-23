import Ionicons from '@expo/vector-icons/Ionicons';
import { driverApi, ERRAND_LABELS, MaskedCallButton, type DriverTrip, type DriverTripBooking, type Place, RideCheckBanner, TripChatSheet, type TripCompleted, useAuthStore, useChannel } from '@itrike/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';

import { AssistanceNotice } from '../../components/AssistanceNotice';
import { DriverSosCard } from '../../components/DriverSosCard';
import { ErrandProofModal } from '../../components/ErrandProofModal';
import { FareEntryModal } from '../../components/FareEntryModal';
import { NoShowButton } from '../../components/NoShowButton';
import { PassengerCount } from '../../components/PassengerCount';
import { PinVerificationModal } from '../../components/PinVerificationModal';
import { mmss, useNow } from '../../hooks/useNow';
import { useTrackingStatus } from '../../services/locationTask';
import { dismissFailure, flush, type QueuedStep, submit, useOfflineQueue } from '../../services/offlineQueue';
import { type StringKey, useT, useTl } from '../../i18n';

type Step = 'to_pickup' | 'waiting' | 'on_board' | 'dropped_off' | 'no_show';

interface Stop {
  booking: DriverTripBooking;
  step: Step;
  /** This step was done offline and is still waiting to be sent. */
  unsynced: boolean;
}

const peso = (n: number) => `${n < 0 ? '-' : ''}₱${Math.abs(n).toFixed(2)}`;
const NO_APP_LABEL: Record<string, StringKey> = { WALK_IN: 'trip.walkIn', HOTLINE: 'trip.phonedIn', SMS: 'trip.byText' };

/** Where each passenger is, counting steps saved offline as done. */
function stopsOf(trip: DriverTrip, pending: QueuedStep[]): Stop[] {
  const has = (kind: QueuedStep['kind'], id: string) => pending.some((s) => s.kind === kind && 'bookingId' in s && s.bookingId === id);
  return trip.bookings.map((b) => {
    if (b.status === 'NO_SHOW') return { booking: b, step: 'no_show', unsynced: false };
    if (b.status === 'COMPLETED') return { booking: b, step: 'dropped_off', unsynced: false };
    if (has('dropoff', b.id)) return { booking: b, step: 'dropped_off', unsynced: true };
    if (b.status === 'BOARDED') return { booking: b, step: 'on_board', unsynced: false };
    if (has('pickup', b.id) || has('errand-pickup', b.id)) return { booking: b, step: 'on_board', unsynced: true };
    if (b.driver_arrived_at) return { booking: b, step: 'waiting', unsynced: false };
    if (has('arrive', b.id)) return { booking: b, step: 'waiting', unsynced: true };
    return { booking: b, step: 'to_pickup', unsynced: false };
  });
}

/** Turn-by-turn directions in Google Maps (or the browser), with the tricycle as a car. */
function navigate(place: Place) {
  void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}&travelmode=driving`);
}

/** fill: share a row with another button. Off for a button on its own line, which would otherwise stretch down the screen. */
function Button({
  label,
  onPress,
  tone = 'primary',
  disabled,
  fill = true,
}: {
  label: string;
  onPress: () => void;
  tone?: 'primary' | 'ghost';
  disabled?: boolean;
  fill?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      className={`${fill ? 'flex-1' : ''} items-center rounded-xl py-3.5 ${tone === 'primary' ? (disabled ? 'bg-brand-amber/40' : 'bg-brand-amber') : 'border border-ink/20'} active:opacity-80`}
    >
      <Text className={`text-base font-semibold ${tone === 'primary' ? 'text-brand-navy' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}

function WaitTimer({ endsAt }: { endsAt: string }) {
  const now = useNow();
  const t = useT();
  const left = Date.parse(endsAt) - now;
  return (
    <Text className={`text-sm font-medium ${left > 0 ? 'text-amber-700 dark:text-brand-amber' : 'text-red-700 dark:text-red-200'}`}>
      {left > 0 ? t('trip.waitLeft', { time: mmss(left) }) : t('trip.waitOver')}
    </Text>
  );
}

function StopCard({
  stop,
  current,
  trip,
  onPin,
  onProof,
  onFare,
  onNote,
  onChat,
}: {
  stop: Stop;
  current: boolean;
  trip: DriverTrip;
  onPin: (b: DriverTripBooking) => void;
  /** Phase 24: the photo step of a pabili or padala. */
  onProof: (b: DriverTripBooking, stage: 'pickup' | 'delivery') => void;
  /** Phase 39.4: a text ride whose fare the driver enters at drop-off. */
  onFare: (b: DriverTripBooking) => void;
  onNote: (note: string) => void;
  onChat: (b: DriverTripBooking) => void;
}) {
  const { booking: b, step, unsynced } = stop;
  const t = useT();
  const tl = useTl();
  const [busy, setBusy] = useState(false);
  const name = b.passenger.name;
  // Phase 45.7: never collect again what the passenger already paid in the app.
  const paid = b.paid_in_app ?? 0;
  const collect = (due: number) => (due > 0 ? t('trip.collect', { name, fare: peso(due) }) : tl('{name} dropped off. Paid in the app: collect nothing.', { name }));

  const run = async (sent: string | ((data: unknown) => string), offline: string, step: Parameters<typeof submit>[0]) => {
    setBusy(true);
    const r = await submit(step);
    setBusy(false);
    onNote(r.status === 'sent' ? (typeof sent === 'function' ? sent(r.data) : sent) : r.status === 'queued' ? `${offline} ${t('trip.sendLater')}` : r.message);
  };

  const done = step === 'dropped_off' || step === 'no_show';
  const errand = b.errand ?? null;
  const pabili = errand?.kind === 'PABILI';
  const errandTitle: Record<Step, string> = {
    to_pickup: pabili ? t('trip.errand.toStore') : t('trip.errand.pickParcel', { name }),
    waiting: pabili ? t('trip.errand.buy') : t('trip.errand.getParcel', { name }),
    on_board: pabili ? t('trip.errand.bring', { name }) : t('trip.errand.deliver', { name: errand?.recipient_name ?? t('trip.errand.receiver') }),
    dropped_off: t('trip.errand.delivered'),
    no_show: t('trip.noShow', { name }),
  };
  const title = errand
    ? errandTitle[step]
    : step === 'to_pickup'
      ? t('trip.pickUp', { name })
      : step === 'waiting'
        ? t('trip.waitingFor', { name })
        : step === 'on_board'
          ? t('trip.dropOff', { name })
          : step === 'no_show'
            ? t('trip.noShow', { name })
            : t('trip.droppedOff', { name });
  const place = step === 'on_board' || step === 'dropped_off' ? b.dropoff : b.pickup;
  // Phase 21: booked by the TODA dispatcher, the hotline or a text: no chat, the PIN came from them.
  const noApp = b.channel && b.channel !== 'APP' && NO_APP_LABEL[b.channel] ? t(NO_APP_LABEL[b.channel]) : null;

  return (
    <View className={`gap-3 rounded-2xl border p-4 ${current ? 'border-brand-amber/60 bg-surface' : 'border-ink/10 bg-brand-navy/60'}`}>
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1 gap-0.5">
          <Text className={`text-lg font-semibold ${done ? 'text-muted' : 'text-ink'}`}>{title}</Text>
          {place && <Text className="text-sm text-ink-2">{place.address ?? t('offer.pinned')}</Text>}
        </View>
        <Text className="text-base font-semibold text-ink">{peso(b.fare)}</Text>
      </View>

      {paid > 0 && step !== 'no_show' && (
        <View className="flex-row items-center gap-2 rounded-xl bg-brand-emerald/15 px-3 py-2">
          <Ionicons name="checkmark-circle" size={18} className="text-emerald-700 dark:text-brand-emerald" />
          <Text className="flex-1 text-sm font-semibold text-ink">
            {(b.cash_due ?? 0) > 0 ? tl('Paid {paid} in the app. Collect {due} in cash.', { paid: peso(paid), due: peso(b.cash_due ?? 0) }) : tl('Paid in the app. Collect nothing.')}
          </Text>
        </View>
      )}

      {!done && noApp && (
        <View className="flex-row items-center gap-2 self-start rounded-full bg-ink/10 px-3 py-1.5" accessibilityLabel={t('trip.noApp.a11y', { how: noApp })}>
          <Ionicons name="call-outline" size={15} className="text-amber-600 dark:text-amber-300" />
          <Text className="text-sm font-semibold text-ink">{t('trip.noApp', { how: noApp })}</Text>
        </View>
      )}
      {/* Phase 39.5: a rider without the app has a phone: a masked call through iPasada. */}
      {!done && noApp && b.can_call && <MaskedCallButton bookingId={b.id} name={name} />}
      {!done && !noApp && (
        <Pressable
          onPress={() => onChat(b)}
          accessibilityRole="button"
          accessibilityLabel={t('trip.message', { name })}
          className="flex-row items-center gap-2 self-start rounded-full border border-ink/20 px-3 py-1.5 active:bg-ink/10"
        >
          <Ionicons name="chatbubble-ellipses-outline" size={15} className="text-amber-600 dark:text-amber-300" />
          <Text className="text-sm font-semibold text-ink">{t('trip.message', { name: name.split(' ')[0] })}</Text>
          {(trip.safety?.unread_messages[b.id] ?? 0) > 0 && (
            <View className="rounded-full bg-brand-amber px-1.5">
              <Text className="text-xs font-bold text-brand-navy">{trip.safety?.unread_messages[b.id]}</Text>
            </View>
          )}
        </Pressable>
      )}
      {unsynced && <Text className="text-xs font-medium text-amber-700 dark:text-brand-amber">{t('trip.unsynced')}</Text>}
      {errand && errand.items && !done && (
        <View className="gap-1 rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 px-3 py-2" accessibilityLabel={`${ERRAND_LABELS[errand.kind]}: ${errand.items}`}>
          <Text className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-brand-emerald">
            {ERRAND_LABELS[errand.kind]} · {t('trip.errand.feeIncluded', { fee: peso(errand.errand_fee) })}
          </Text>
          <Text className="text-sm text-ink">{errand.items}</Text>
          {pabili && errand.budget != null && (
            <Text className="text-sm text-amber-700 dark:text-brand-amber">
              {errand.item_cost != null
                ? t('trip.errand.collect', { cost: peso(errand.item_cost), due: peso(errand.amount_due ?? b.fare) })
                : t('trip.errand.budget', { budget: peso(errand.budget) })}
            </Text>
          )}
          {!pabili && errand.recipient_name && step === 'on_board' && (
            <Pressable
              onPress={() => errand.recipient_phone && void Linking.openURL(`tel:${errand.recipient_phone}`)}
              accessibilityRole="button"
              accessibilityLabel={t('trip.call', { name: errand.recipient_name })}
              className="mt-1 flex-row items-center gap-2 self-start rounded-full border border-ink/20 px-3 py-1.5 active:bg-ink/10"
            >
              <Ionicons name="call-outline" size={15} className="text-amber-600 dark:text-amber-300" />
              <Text className="text-sm font-semibold text-ink">
                {t('trip.call', { name: errand.recipient_name })} · {errand.recipient_phone}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {!done && <PassengerCount count={b.passenger_count} />}
      {!done && (b.assistance?.length ? <AssistanceNotice items={b.assistance} /> : b.has_baggage && <Text className="text-sm text-amber-700 dark:text-brand-amber">{t('offer.bags')}</Text>)}
      {b.pickup_note && step === 'to_pickup' && (
        <View className="flex-row gap-2 rounded-xl bg-ink/10 px-3 py-2" accessibilityLabel={t('trip.note', { note: b.pickup_note })}>
          <Ionicons name="chatbox-ellipses-outline" size={16} className="text-amber-600 dark:text-brand-amber" />
          <Text className="flex-1 text-sm text-ink">“{b.pickup_note}”</Text>
        </View>
      )}

      {step === 'to_pickup' && b.pickup && (
        <View className="flex-row gap-2">
          <Button label={t('trip.navigate')} tone="ghost" onPress={() => navigate(b.pickup!)} />
          <Button
            label={busy ? t('trip.sending') : t('trip.arrived')}
            disabled={busy}
            onPress={() =>
              run(t('trip.arrived.sent', { name }), t('trip.arrived.offline'), {
                kind: 'arrive',
                tripId: trip.id,
                bookingId: b.id,
              })
            }
          />
        </View>
      )}

      {step === 'waiting' && (
        <View className="gap-2">
          {b.wait_ends_at && <WaitTimer endsAt={b.wait_ends_at} />}
          <View className="flex-row gap-2">
            {errand ? (
              <Button label={pabili ? t('trip.errand.bought') : t('trip.errand.gotIt')} onPress={() => onProof(b, 'pickup')} />
            ) : (
              <Button label={t('trip.enterPin')} onPress={() => onPin(b)} />
            )}
          </View>
          {/* A pabili starts at a store, so there is nobody to miss. */}
          {!pabili && <NoShowButton bookingId={b.id} passengerName={name} waitEndsAt={unsynced ? null : b.wait_ends_at} onDone={onNote} />}
        </View>
      )}

      {step === 'on_board' && b.dropoff && (
        <View className="flex-row gap-2">
          <Button label={t('trip.navigate')} tone="ghost" onPress={() => navigate(b.dropoff!)} />
          <Button
            label={busy ? t('trip.sending') : errand ? t('trip.errand.deliveredPhoto') : t('trip.droppedOffButton')}
            disabled={busy}
            onPress={() =>
              errand
                ? onProof(b, 'delivery')
                : b.fare_at_dropoff
                  ? onFare(b)
                  :
              run((d) => collect((d as { amount_due?: number } | null)?.amount_due ?? b.cash_due ?? b.fare), `${collect(b.cash_due ?? b.fare)} ${t('trip.savedOffline')}`, {
                kind: 'dropoff',
                tripId: trip.id,
                bookingId: b.id,
              })
            }
          />
        </View>
      )}
    </View>
  );
}

function TrackingLine() {
  const tl = useTl();
  const t = useTrackingStatus();
  const now = useNow(t.lastSentAt !== null, 5000);
  if (t.problem) return <Text className="text-sm text-red-700 dark:text-red-200">{t.problem}</Text>;
  if (t.mode === 'off') return <Text className="text-sm text-red-700 dark:text-red-200">{tl('Location is off. Turn it on so your passenger can follow the trip.')}</Text>;
  const ago = t.lastSentAt ? Math.round((now - t.lastSentAt) / 1000) : null;
  return (
    <Text className="text-xs text-muted">
      {t.mode === 'background' ? tl('Sharing your location, also with the app minimised.') : tl('Sharing your location while the app is open.')}
      {ago !== null ? ' ' + (ago < 10 ? tl('Last sent just now.') : tl('Last sent {ago}s ago.', { ago })) : ''}
    </Text>
  );
}

/**
 * Task 9.6: the driver's trip. Each passenger goes Pick up → Arrived (5-minute wait) →
 * boarding PIN → Drop off; then Finish trip settles the commission. Steps work offline
 * (offlineQueue) and the GPS is shared throughout (locationTask, started in the root layout).
 */
export function ActiveTripScreen() {
  const tl = useTl();
  const router = useRouter();
  const t = useT();
  const queryClient = useQueryClient();
  const trip = useQuery({ queryKey: ['current-trip'], queryFn: driverApi.currentTrip, refetchInterval: 15_000 });
  const { pending, failures } = useOfflineQueue();
  const [pinFor, setPinFor] = useState<DriverTripBooking | null>(null);
  const [proofFor, setProofFor] = useState<{ booking: DriverTripBooking; stage: 'pickup' | 'delivery' } | null>(null);
  const [fareFor, setFareFor] = useState<DriverTripBooking | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [summary, setSummary] = useState<TripCompleted | 'queued' | null>(null);
  const [chatWith, setChatWith] = useState<DriverTripBooking | null>(null);
  const user = useAuthStore((s) => s.user)!;
  // Phase 19: a ride check or a passenger's message refreshes the trip at once.
  useChannel(`driver.${user.id}`, 'RideCheckChanged', () => queryClient.invalidateQueries({ queryKey: ['current-trip'] }));
  useChannel(`driver.${user.id}`, 'TripMessageSent', () => queryClient.invalidateQueries({ queryKey: ['current-trip'] }));

  // A note describes the last tap only; let it go after a while so it never outlives the step.
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 8000);
    return () => clearTimeout(t);
  }, [note]);

  const data = trip.data ?? null;
  useChannel(data ? `trip.${data.id}` : null, 'TripStatusChanged', () => queryClient.invalidateQueries({ queryKey: ['current-trip'] }));

  const back = () => router.navigate('/');

  if (summary) {
    return (
      <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-4 p-4">
        <View className="gap-3 rounded-2xl border border-brand-emerald/50 bg-brand-emerald/10 p-5">
          <Text className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-brand-emerald" accessibilityRole="header">{tl('Trip finished')}</Text>
          {summary === 'queued' ? (
            <Text className="text-base text-ink">{t('trip.finishQueued')}</Text>
          ) : (
            <>
              <Text className="text-3xl font-semibold text-ink">{peso(summary.gross_fare)}</Text>
              <Text className="text-sm text-ink-2">
                {tl(summary.passengers === 1 ? '1 passenger · commission {commission}' : '{passengers} passengers · commission {commission}', { passengers: summary.passengers, commission: peso(summary.commission) })}
                {summary.wallet ? tl(' · wallet {balance}', { balance: peso(summary.wallet.balance) }) : ''}
              </Text>
              <Text className={`text-sm ${summary.wallet?.is_locked ? 'text-red-700 dark:text-red-200' : 'text-ink-2'}`}>{summary.message}</Text>
            </>
          )}
        </View>
        <Button label={t('trip.back')} onPress={back} fill={false} />
      </ScrollView>
    );
  }

  // Still loading, or refetching a cached "no trip" right after accepting a ride.
  if (trip.isLoading || (!data && trip.isFetching)) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" accessibilityLabel={tl('Loading your trip')} />
      </View>
    );
  }

  if (!data) {
    return (
      <View className="flex-1 gap-4 bg-canvas p-4">
        <View className="gap-2 rounded-2xl border border-ink/10 bg-surface p-5">
          <Text className="text-lg font-semibold text-ink">{t('trip.none')}</Text>
          <Text className="text-sm text-ink-2">{note ?? t('trip.none.body')}</Text>
        </View>
        <Button label={t('trip.back')} onPress={back} fill={false} />
      </View>
    );
  }

  const stops = stopsOf(data, pending);
  const openStops = stops.filter((s) => s.step !== 'dropped_off' && s.step !== 'no_show');
  const anyDroppedOff = stops.some((s) => s.step === 'dropped_off');
  const finishPending = pending.some((s) => s.kind === 'complete' && s.tripId === data.id);
  const canFinish = openStops.length === 0 && anyDroppedOff;

  const finish = async () => {
    setFinishing(true);
    const r = await submit({ kind: 'complete', tripId: data.id });
    setFinishing(false);
    if (r.status === 'sent') setSummary(r.data as TripCompleted);
    else if (r.status === 'queued') setSummary('queued');
    else setNote(r.message);
  };

  const tripPending = pending.filter((s) => s.tripId === data.id);

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerClassName="gap-4 p-4"
      refreshControl={<RefreshControl refreshing={trip.isRefetching} onRefresh={() => void trip.refetch()} tintColor="#F59E0B" />}
    >
      <View className="gap-1">
        <Text className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-brand-amber">
          {data.bookings[0]?.errand ? ERRAND_LABELS[data.bookings[0].errand.kind] : data.trip_type === 'IRIDE' ? 'iRide' : 'weRide'}
          {data.terminal ? tl(' · from {name}', { name: data.terminal.name }) : ''}
        </Text>
        <TrackingLine />
      </View>

      {trip.isError && (
        <View className="rounded-xl border border-ink/10 bg-surface p-3" accessibilityRole="alert">
          <Text className="text-sm text-ink-2">{tl('No signal. This is the trip as last saved on this phone; it updates by itself when you are back online.')}</Text>
        </View>
      )}

      {tripPending.length > 0 && (
        <View className="flex-row items-center gap-3 rounded-xl border border-brand-amber/50 bg-brand-amber/10 p-3" accessibilityRole="alert">
          <Text className="flex-1 text-sm text-ink">
            {tripPending.length === 1
              ? tl('Offline: 1 step saved on this phone. It sends by itself when you are back online.')
              : tl('Offline: {n} steps saved on this phone. They send by themselves when you are back online.', { n: tripPending.length })}
          </Text>
          <Pressable onPress={() => void flush()} accessibilityRole="button" className="rounded-lg bg-brand-amber px-3 py-2">
            <Text className="text-sm font-semibold text-brand-navy">{t('trip.sendNow')}</Text>
          </Pressable>
        </View>
      )}

      {failures.map((f) => (
        <Pressable
          key={f.step.id}
          onPress={() => dismissFailure(f.step.id)}
          accessibilityRole="alert"
          accessibilityHint={tl('Tap to dismiss')}
          className="rounded-xl border border-brand-crimson/50 bg-brand-crimson/10 p-3"
        >
          <Text className="text-sm text-red-700 dark:text-red-100">
            {f.step.kind === 'pickup' ? tl('A boarding PIN saved offline was refused: ') : tl('A step saved offline was refused: ')}
            {f.photoLost ? tl('The photo saved on this phone is gone. Take it again.') : f.message}
          </Text>
          <Text className="mt-1 text-xs text-red-700 dark:text-red-200">{t('trip.tapDismiss')}</Text>
        </Pressable>
      ))}

      {note && (
        <Pressable onPress={() => setNote(null)} accessibilityRole="alert" className="rounded-xl bg-surface p-3">
          <Text className="text-sm text-ink">{note}</Text>
        </Pressable>
      )}

      {data.safety?.ride_check && !data.safety.ride_check.answered && <RideCheckBanner check={data.safety.ride_check} refreshKey={['current-trip']} />}

      {stops.map((s) => (
        <StopCard key={s.booking.id} stop={s} current={s === openStops[0]} trip={data} onPin={setPinFor} onProof={(booking, stage) => setProofFor({ booking, stage })} onFare={setFareFor} onNote={setNote} onChat={setChatWith} />
      ))}

      {canFinish && (
        <View className="gap-2 rounded-2xl border border-brand-emerald/50 bg-brand-emerald/10 p-4">
          <Text className="text-base font-semibold text-ink">{t('trip.allDropped')}</Text>
          <Text className="text-sm text-ink-2">{t('trip.allDropped.body')}</Text>
          <Button label={finishing || finishPending ? t('trip.finishing') : t('trip.finish')} disabled={finishing || finishPending} onPress={finish} fill={false} />
        </View>
      )}

      {/* Fallback position: the first passenger's pickup, if the phone has no fix. */}
      <DriverSosCard tripId={data.id} fallback={data.bookings.find((b) => b.pickup)?.pickup ?? null} />

      <TripChatSheet
        visible={!!chatWith}
        bookingId={chatWith?.id ?? ''}
        title={t('trip.chat', { name: chatWith?.passenger.name.split(' ')[0] ?? t('trip.passenger') })}
        onClose={() => {
          setChatWith(null);
          queryClient.invalidateQueries({ queryKey: ['current-trip'] });
        }}
      />

      {proofFor && (
        <ErrandProofModal
          tripId={data.id}
          booking={proofFor.booking}
          stage={proofFor.stage}
          onClose={() => setProofFor(null)}
          onDone={(n) => {
            setProofFor(null);
            setNote(n);
            void queryClient.invalidateQueries({ queryKey: ['current-trip'] });
          }}
        />
      )}

      {fareFor && (
        <FareEntryModal
          tripId={data.id}
          booking={fareFor}
          onClose={() => setFareFor(null)}
          onDone={(n) => {
            setFareFor(null);
            setNote(n);
            void queryClient.invalidateQueries({ queryKey: ['current-trip'] });
          }}
        />
      )}
      {pinFor && (
        <PinVerificationModal
          passengerName={pinFor.passenger.name}
          onSubmit={(pin) => submit({ kind: 'pickup', tripId: data.id, bookingId: pinFor.id, pin })}
          onClose={() => setPinFor(null)}
          onDone={(n) => {
            setPinFor(null);
            setNote(n);
          }}
        />
      )}
    </ScrollView>
  );
}
