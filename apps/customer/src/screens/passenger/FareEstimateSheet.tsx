import {
  authErrorMessage,
  ErrorBox,
  type FareQuote,
  type LatLng,
  newIdempotencyKey,
  passengerApi,
  type PaymentMethod,
  type PaymentUpgradeRequired,
  PrimaryButton,
} from '@itrike/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { Tier2KycPromptModal } from '../../components/Tier2KycPromptModal';
import type { DeviceFix } from '../../lib/useDeviceLocation';

type Service = 'IRIDE' | 'WERIDE';

const SERVICES: { id: Service; name: string; badge: string; active: string }[] = [
  { id: 'IRIDE', name: 'iRide', badge: 'bg-brand-amber', active: 'border-brand-amber' },
  { id: 'WERIDE', name: 'weRide', badge: 'bg-brand-sky', active: 'border-brand-sky' },
];

const PAYMENTS: { id: PaymentMethod; label: string }[] = [
  { id: 'CASH', label: 'Cash' },
  { id: 'GCASH', label: 'GCash' },
  { id: 'MAYA', label: 'Maya' },
];

const peso = (n: number) => `₱${n.toFixed(2)}`;
const km = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

function Breakdown({ quote }: { quote: FareQuote }) {
  const rows: [string, number][] = [
    ['Base fare', quote.base_fare],
    [`Distance (${km(quote.distance_meters)})`, quote.excess_fare],
  ];
  if (quote.peak_surcharge > 0) rows.push([`Rush hour (×${quote.peak_multiplier.toFixed(2)})`, quote.peak_surcharge]);
  if (quote.night_differential > 0) rows.push(['Night trip', quote.night_differential]);
  if (quote.discount_amount > 0) rows.push([`${quote.discount_type} discount (20%)`, -quote.discount_amount]);

  return (
    <View className="gap-1.5 rounded-xl bg-slate-50 p-3">
      {rows.map(([label, amount]) => (
        <View key={label} className="flex-row justify-between">
          <Text className="text-sm text-slate-600">{label}</Text>
          <Text className={`text-sm ${amount < 0 ? 'text-brand-emerald' : 'text-slate-700'}`}>{amount < 0 ? `−${peso(-amount)}` : peso(amount)}</Text>
        </View>
      ))}
      <View className="mt-1 flex-row justify-between border-t border-slate-200 pt-2">
        <Text className="text-base font-semibold text-brand-navy">Total</Text>
        <Text className="text-base font-semibold text-brand-navy">{peso(quote.total)}</Text>
      </View>
    </View>
  );
}

/**
 * Task 9.3: the fare sheet after a drop-off is chosen. Prices iRide and weRide from the
 * backend (POST /passenger/fare-estimate), shows the breakdown and rush-hour pricing, takes
 * the baggage declaration and payment method, and books. A ride that needs Tier 2 or
 * pre-payment opens the upgrade prompt instead of failing.
 */
export function FareEstimateSheet({ fix, dropoff, dropoffName, onCancel }: { fix: DeviceFix; dropoff: LatLng; dropoffName: string | null; onCancel: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [service, setService] = useState<Service>('IRIDE');
  const [payment, setPayment] = useState<PaymentMethod>('CASH');
  const [baggage, setBaggage] = useState(false);
  const [upgrade, setUpgrade] = useState<Pick<PaymentUpgradeRequired, 'triggers' | 'options'> | null>(null);

  // The fix changes every few meters; rounding it (about 11 m) keeps the estimate's query key
  // stable, so it is not refetched on every GPS update.
  const lat = Number(fix.latitude.toFixed(4));
  const lng = Number(fix.longitude.toFixed(4));
  const where = {
    pickup_latitude: lat,
    pickup_longitude: lng,
    dropoff_latitude: dropoff.latitude,
    dropoff_longitude: dropoff.longitude,
    booker_latitude: lat,
    booker_longitude: lng,
    gps_accuracy_meters: Math.ceil(fix.accuracy / 5) * 5,
    is_mock_gps: fix.mocked,
  };

  const estimate = useQuery({
    queryKey: ['fare-estimate', where, payment],
    queryFn: () => passengerApi.fareEstimate({ ...where, payment_method: payment }),
    // Keep the sheet on screen while a new payment method or GPS fix is re-priced.
    placeholderData: keepPreviousData,
    retry: false,
  });

  // One key per booking attempt: a retry after a timeout returns the same booking.
  const attemptKey = useRef<{ key: string; signature: string } | null>(null);
  const option = estimate.data?.options[service];

  const book = useMutation({
    mutationFn: () => {
      const body = {
        ...where,
        trip_type: option!.trip_type,
        payment_method: payment,
        has_baggage: baggage,
        dropoff_address: dropoffName ?? undefined,
      };
      const signature = JSON.stringify(body);
      if (attemptKey.current?.signature !== signature) attemptKey.current = { key: newIdempotencyKey(), signature };
      return passengerApi.createBooking(body, attemptKey.current.key);
    },
    onSuccess: (res) => {
      attemptKey.current = null;
      queryClient.setQueryData(['booking', res.booking.id], { booking: res.booking, dispatch: res.dispatch });
      router.push({ pathname: '/booking/[id]', params: { id: res.booking.id } });
    },
    onError: (e) => {
      const data = isAxiosError(e) ? (e.response?.data as Partial<PaymentUpgradeRequired> | undefined) : undefined;
      if (data?.reason === 'PAYMENT_UPGRADE_REQUIRED') setUpgrade({ triggers: data.triggers ?? [], options: data.options ?? [] });
    },
  });

  const needsUpgrade = estimate.data?.payment.upgrade_required ?? false;
  const onBook = () => {
    if (needsUpgrade && estimate.data) {
      setUpgrade({ triggers: estimate.data.payment.triggers, options: estimate.data.payment.options });
      return;
    }
    book.mutate();
  };

  const bookError = book.error && !(isAxiosError(book.error) && (book.error.response?.data as { reason?: string })?.reason === 'PAYMENT_UPGRADE_REQUIRED') ? authErrorMessage(book.error) : null;

  return (
    <ScrollView className="max-h-[70%] rounded-t-3xl border border-slate-200 bg-white" contentContainerClassName="gap-4 p-4 pb-6" keyboardShouldPersistTaps="handled">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500">Drop-off</Text>
          <Text className="text-base font-semibold text-brand-navy" numberOfLines={2}>
            {dropoffName ?? `Pinned point (${dropoff.latitude.toFixed(5)}, ${dropoff.longitude.toFixed(5)})`}
          </Text>
          {estimate.data && (
            <Text className="text-sm text-slate-500">
              {km(estimate.data.distance_meters)} straight line · {estimate.data.toda.name}
            </Text>
          )}
        </View>
        <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
          <Text className="text-sm font-semibold text-brand-sky">Change</Text>
        </Pressable>
      </View>

      {estimate.isLoading ? (
        <View className="items-center py-6">
          <ActivityIndicator color="#F59E0B" accessibilityLabel="Getting fares" />
        </View>
      ) : estimate.error ? (
        <>
          <ErrorBox message={authErrorMessage(estimate.error)} />
          <PrimaryButton label="Try again" onPress={() => estimate.refetch()} />
        </>
      ) : estimate.data ? (
        <>
          {estimate.data.peak.active && (
            <View className="flex-row items-center gap-2 rounded-xl border border-brand-amber/50 bg-brand-amber/10 px-3 py-2" accessibilityRole="alert">
              <Text className="text-base">⚡</Text>
              <Text className="flex-1 text-sm text-brand-navy">Rush hour: fares are ×{estimate.data.peak.multiplier.toFixed(2)} right now.</Text>
            </View>
          )}

          <View className="flex-row gap-3" accessibilityRole="radiogroup" accessibilityLabel="Ride type">
            {SERVICES.map((s) => {
              const o = estimate.data!.options[s.id];
              const selected = service === s.id;
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setService(s.id)}
                  disabled={!o.available}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, disabled: !o.available }}
                  aria-checked={selected}
                  className={`flex-1 gap-1 rounded-2xl border-2 p-3 ${selected ? s.active : 'border-slate-200'} ${o.available ? '' : 'opacity-50'}`}
                >
                  <View className="flex-row items-center justify-between">
                    <Text className={`rounded-full px-2 py-0.5 text-xs font-semibold text-white ${s.badge}`}>{s.name}</Text>
                    <Text className="text-base font-semibold text-brand-navy">{o.quote ? peso(o.quote.total) : '—'}</Text>
                  </View>
                  <Text className="text-xs text-slate-600">{o.note}</Text>
                </Pressable>
              );
            })}
          </View>

          {option?.quote && <Breakdown quote={option.quote} />}

          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <Text className="text-sm font-medium text-brand-navy">I have bags that need space</Text>
              <Text className="text-xs text-slate-500">{service === 'WERIDE' ? 'On a shared ride, big bags may take a seat.' : 'Your driver sees this before accepting.'}</Text>
            </View>
            <Switch value={baggage} onValueChange={setBaggage} accessibilityLabel="I have bags that need space" trackColor={{ true: '#F59E0B', false: '#CBD5E1' }} />
          </View>

          <View className="gap-2">
            <Text className="text-sm font-medium text-brand-navy">Payment</Text>
            <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel="Payment method">
              {PAYMENTS.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => setPayment(p.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: payment === p.id }}
                  aria-checked={payment === p.id}
                  className={`flex-1 items-center rounded-xl border py-2.5 ${payment === p.id ? 'border-brand-navy bg-brand-navy' : 'border-slate-300'}`}
                >
                  <Text className={`text-sm font-semibold ${payment === p.id ? 'text-white' : 'text-brand-navy'}`}>{p.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {needsUpgrade && (
            <Pressable
              onPress={() => setUpgrade({ triggers: estimate.data!.payment.triggers, options: estimate.data!.payment.options })}
              accessibilityRole="button"
              className="rounded-xl border border-brand-sky/40 bg-brand-sky/10 p-3"
            >
              <Text className="text-sm text-brand-navy">This ride needs a verified account or payment ahead. Tap to see your options.</Text>
            </Pressable>
          )}

          <ErrorBox message={bookError} />
          <PrimaryButton
            label={option?.quote ? `Book ${service === 'IRIDE' ? 'iRide' : 'weRide'} · ${peso(option.quote.total)}` : 'Book'}
            busyLabel="Finding a tricycle"
            onPress={onBook}
            disabled={!option?.available || estimate.isPlaceholderData}
            busy={book.isPending}
          />
        </>
      ) : null}

      <Tier2KycPromptModal
        visible={!!upgrade}
        triggers={upgrade?.triggers ?? []}
        options={upgrade?.options ?? []}
        onClose={() => setUpgrade(null)}
        onPayAhead={(m) => {
          setPayment(m);
          setUpgrade(null);
        }}
        onVerify={() => {
          setUpgrade(null);
          router.push('/verify-identity');
        }}
      />
    </ScrollView>
  );
}
