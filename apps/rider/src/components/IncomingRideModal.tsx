import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, driverApi, ErrorBox, type QueueStatus, type RideOffer, useAuthStore, useChannel } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, Vibration, View } from 'react-native';
import { Text } from '@itrike/shared';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '../i18n';
import { AssistanceNotice } from './AssistanceNotice';
import { PassengerCount } from './PassengerCount';

type TimedOffer = RideOffer & { deadline: number };

const OFFER_SECONDS = 20;

const withDeadline = (o: RideOffer): TimedOffer => ({ ...o, deadline: Date.now() + o.expires_in * 1000 });
const km = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

/** Ticks every quarter second while an offer is open. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

/**
 * Task 9.5: the full-screen ride offer. Arrives over Reverb (DispatchOfferSent on
 * private-driver.{id}); while the driver is in a queue the app also asks
 * GET /driver/offers/current, so a missed event or an app restart still shows it.
 */
export function IncomingRideModal({ inQueue }: { inQueue: boolean }) {
  const user = useAuthStore((s) => s.user)!;
  const t = useT();
  const queryClient = useQueryClient();
  const [closed, setClosed] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<string | null>(null);
  const router = useRouter();

  // The outcome note fades after a few seconds so it never describes an older offer.
  useEffect(() => {
    if (!outcome) return;
    const t = setTimeout(() => setOutcome(null), 6000);
    return () => clearTimeout(t);
  }, [outcome]);

  const current = useQuery({
    queryKey: ['current-offer'],
    queryFn: async () => {
      const o = await driverApi.currentOffer();
      return o ? withDeadline(o) : null;
    },
    enabled: inQueue,
    refetchInterval: 8000,
  });

  useChannel<RideOffer>(`driver.${user.id}`, 'DispatchOfferSent', (o) => {
    Vibration.vibrate([0, 400, 200, 400]);
    setOutcome(null);
    queryClient.setQueryData(['current-offer'], withDeadline(o));
    queryClient.invalidateQueries({ queryKey: ['queue-status'] });
  });

  // The passenger cancelled before you answered: close the offer at once. Your place in line is kept.
  useChannel<{ offer_id: string; reason: string }>(`driver.${user.id}`, 'DispatchOfferWithdrawn', (e) => {
    setClosed((c) => [...c, e.offer_id]);
    if (queryClient.getQueryData<RideOffer & { deadline: number }>(['current-offer'])?.offer_id === e.offer_id) {
      queryClient.setQueryData(['current-offer'], null);
      setOutcome(t('offer.withdrawn'));
    }
    queryClient.invalidateQueries({ queryKey: ['queue-status'] });
  });

  const offer = current.data && !closed.includes(current.data.offer_id) ? current.data : null;
  const now = useNow(!!offer);
  const left = offer ? Math.max(0, offer.deadline - now) : 0;
  const expired = !!offer && left === 0;

  const finish = (message: string | null) => {
    if (offer) setClosed((c) => [...c, offer.offer_id]);
    setOutcome(message);
    // The offer is answered: drop the "you have an offer" state at once, then refetch the real place.
    queryClient.setQueryData<QueueStatus>(['queue-status'], (old) => (old?.status === 'OFFERED' ? { ...old, status: 'WAITING' } : old));
    queryClient.invalidateQueries({ queryKey: ['queue-status'] });
  };

  const accept = useMutation({
    mutationFn: () => driverApi.acceptOffer(offer!.offer_id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current-trip'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      finish(null);
      router.navigate('/trip'); // pickup, navigation, PIN and drop-off (Task 9.6)
    },
  });
  const decline = useMutation({
    mutationFn: () => driverApi.declineOffer(offer!.offer_id),
    onSuccess: () => finish(t('offer.declined')),
  });

  const busy = accept.isPending || decline.isPending;
  const error = accept.error ?? decline.error;
  const seconds = Math.ceil(left / 1000);
  // Offers always last 20 seconds (DispatchOfferSent::OFFER_SECONDS); a late-fetched offer starts part-way.
  const progress = Math.min(1, left / (OFFER_SECONDS * 1000));
  const errand = offer?.errand ?? null;
  const ride = errand
    ? errand.kind === 'PABILI'
      ? t('offer.type.pabili')
      : t('offer.type.padala')
    : offer?.trip_type === 'IRIDE'
      ? 'iRide'
      : offer?.trip_type === 'WERIDE'
        ? t('offer.type.weride')
        : t('offer.type.shared');

  return (
    <>
      <Modal visible={!!offer} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => undefined}>
        <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
          {offer && (
            <View className="flex-1 gap-5 p-5" accessibilityViewIsModal>
              <View className="gap-2">
                <Text className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-brand-amber" accessibilityRole="header">
                  {errand ? t('offer.newErrand', { kind: errand.kind === 'PABILI' ? 'pabili' : 'padala' }) : t('offer.new')}
                </Text>
                <Text className="text-3xl font-semibold text-ink">₱{offer.fare.toFixed(2)}</Text>
                <Text className="text-base text-ink-2">{ride}</Text>
              </View>

              <View
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={expired ? t('offer.expired') : t('offer.secondsLeft', { n: seconds })}
                className="gap-1"
              >
                <View className="h-3 overflow-hidden rounded-full bg-ink/10">
                  <View
                    className={`h-full rounded-full ${seconds <= 5 ? 'bg-brand-crimson' : 'bg-brand-amber'}`}
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </View>
                <Text className={`text-right text-sm font-semibold ${seconds <= 5 ? 'text-red-600 dark:text-red-300' : 'text-ink-2'}`}>
                  {expired ? t('offer.timeUp') : t('offer.toAnswer', { n: seconds })}
                </Text>
              </View>

              <View className="gap-3 rounded-2xl border border-ink/10 bg-canvas p-4">
                <View className="gap-0.5">
                  <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{t('offer.pickup')}</Text>
                  <Text className="text-base font-medium text-ink">{offer.pickup.address ?? t('offer.pinnedNear')}</Text>
                  {offer.pickup_distance_meters !== null && (
                    <Text className="text-sm text-amber-700 dark:text-brand-amber">{t('offer.fromTerminal', { km: km(offer.pickup_distance_meters) })}</Text>
                  )}
                  {offer.pickup_note && (
                    <View className="mt-1.5 flex-row gap-2 rounded-xl bg-ink/10 px-3 py-2">
                      <Ionicons name="chatbox-ellipses-outline" size={16} className="text-amber-600 dark:text-brand-amber" />
                      <Text className="flex-1 text-sm text-ink">“{offer.pickup_note}”</Text>
                    </View>
                  )}
                </View>
                <View className="gap-0.5">
                  <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{t('offer.dropoff')}</Text>
                  <Text className="text-base font-medium text-ink">{offer.dropoff.address ?? t('offer.pinned')}</Text>
                  <Text className="text-sm text-ink-2">{t('offer.rideKm', { km: km(offer.ride_distance_meters) })}</Text>
                </View>
                <PassengerCount count={offer.passenger_count} />
                {errand && (
                  <View className="gap-1 rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 px-3 py-2">
                    <Text className="text-sm text-ink">{errand.items}</Text>
                    <Text className="text-sm font-medium text-emerald-700 dark:text-brand-emerald">
                      {t('offer.errandFee', { fee: errand.errand_fee.toFixed(2) })}
                      {errand.budget != null ? ` · ${t('offer.budget', { budget: errand.budget.toFixed(2) })}` : ''}
                    </Text>
                  </View>
                )}
                {offer.assistance?.length ? (
                  <AssistanceNotice items={offer.assistance} />
                ) : (
                  offer.has_baggage && (
                    <View className="rounded-xl border border-brand-amber/50 bg-brand-amber/10 px-3 py-2">
                      <Text className="text-sm font-medium text-amber-700 dark:text-brand-amber">{t('offer.bags')}</Text>
                    </View>
                  )
                )}
              </View>

              <ErrorBox message={error ? authErrorMessage(error) : null} />

              <View className="mt-auto gap-3">
                {expired ? (
                  <Pressable
                    onPress={() => finish(t('offer.missed'))}
                    accessibilityRole="button"
                    className="items-center rounded-2xl bg-ink/10 py-4"
                  >
                    <Text className="text-base font-semibold text-ink">{t('common.close')}</Text>
                  </Pressable>
                ) : (
                  <>
                    <Pressable
                      onPress={() => accept.mutate()}
                      disabled={busy}
                      accessibilityRole="button"
                      accessibilityLabel={t('offer.acceptFor', { fare: offer.fare.toFixed(2) })}
                      className={`items-center rounded-2xl py-5 ${busy ? 'bg-brand-emerald/50' : 'bg-brand-emerald'} active:scale-[0.98]`}
                    >
                      <Text className="text-xl font-bold text-white">{accept.isPending ? t('offer.accepting') : t('offer.accept')}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => decline.mutate()}
                      disabled={busy}
                      accessibilityRole="button"
                      className="items-center rounded-2xl border border-ink/20 py-4 active:opacity-80"
                    >
                      <Text className="text-base font-semibold text-ink-2">{decline.isPending ? t('offer.declining') : t('offer.decline')}</Text>
                    </Pressable>
                    <Text className="text-center text-xs text-muted">{t('offer.declineNote')}</Text>
                  </>
                )}
              </View>
            </View>
          )}
        </SafeAreaView>
      </Modal>

      {outcome && !offer && (
        <Pressable onPress={() => setOutcome(null)} accessibilityRole="alert" className="absolute bottom-24 left-4 right-4 rounded-xl bg-surface px-4 py-3">
          <Text className="text-sm text-ink">{outcome}</Text>
        </Pressable>
      )}
    </>
  );
}
