import {
  authErrorMessage,
  type DeviceFix,
  type ErrandKind,
  ErrorBox,
  type FareQuote,
  type Me,
  type LatLng,
  newIdempotencyKey,
  passengerApi,
  type PaymentMethod,
  type PlaceLabel,
  placesApi,
  type PaymentUpgradeRequired,
  type PassengerRewards,
  pointsDiscount,
  PrimaryButton,
  rewardsApi,
  voucherDiscount,
} from '@itrike/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import { ScheduleRideSheet } from '../../components/ScheduleRideSheet';
import { Tier2KycPromptModal } from '../../components/Tier2KycPromptModal';

type Service = 'IRIDE' | 'WERIDE';

const SERVICES: { id: Service; name: string; badge: string; active: string }[] = [
  { id: 'IRIDE', name: 'iRide', badge: 'bg-brand-amber', active: 'border-brand-amber' },
  { id: 'WERIDE', name: 'weRide', badge: 'bg-brand-sky', active: 'border-brand-sky' },
];

/** Phase 24: a ride, or the driver buys something (pabili) or carries a parcel (padala). */
type Mode = 'RIDE' | ErrandKind;
const MODES: { id: Mode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'RIDE', label: 'Ride', icon: 'person-outline' },
  { id: 'PABILI', label: 'Pabili', icon: 'bag-handle-outline' },
  { id: 'PADALA', label: 'Padala', icon: 'cube-outline' },
];

const inputClass = 'min-h-12 rounded-xl bg-slate-100 px-3 py-3 font-jakarta-medium text-[15px] text-brand-navy';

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

type RewardChoice = { kind: 'POINTS' } | { kind: 'VOUCHER'; id: string } | null;

/**
 * Phase 23: points or one voucher off this fare. Only rewards that work on this fare and TODA
 * are shown; the discount matches what the server takes off.
 */
function RewardPicker({
  rewards,
  total,
  todaId,
  choice,
  onChoose,
}: {
  rewards: PassengerRewards;
  total: number;
  todaId: string;
  choice: RewardChoice;
  onChoose: (c: RewardChoice) => void;
}) {
  const points = pointsDiscount(rewards.points, total);
  const vouchers = rewards.vouchers
    .filter((v) => !v.toda_id || v.toda_id === todaId)
    .map((v) => ({ v, off: voucherDiscount(v, total) }))
    .filter((x): x is { v: (typeof rewards.vouchers)[number]; off: number } => x.off != null && x.off > 0);
  if (points <= 0 && vouchers.length === 0) return null;

  const chip = (key: string, label: string, on: boolean, onPress: () => void) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      className={`rounded-full border px-3 py-2 ${on ? 'border-brand-emerald bg-emerald-50' : 'border-slate-200 bg-white'}`}
    >
      <Text className={`font-jakarta-semibold text-[13px] ${on ? 'text-emerald-800' : 'text-brand-navy'}`}>{label}</Text>
    </Pressable>
  );

  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-brand-navy">Rewards</Text>
      <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel="Use a reward">
        {chip('none', 'None', choice === null, () => onChoose(null))}
        {points > 0 && chip('points', `Points · −${peso(points)}`, choice?.kind === 'POINTS', () => onChoose({ kind: 'POINTS' }))}
        {vouchers.map(({ v, off }) =>
          chip(v.id, `${v.label} · −${peso(off)}`, choice?.kind === 'VOUCHER' && choice.id === v.id, () => onChoose({ kind: 'VOUCHER', id: v.id })),
        )}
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
/**
 * "Save place" under the drop-off, as in Grab: Home and Work in one tap (they replace the
 * old one), or any other place with a name.
 */
function SavePlace({ dropoff, suggestedName }: { dropoff: LatLng; suggestedName: string | null }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState(suggestedName ?? '');
  const save = useMutation({
    mutationFn: (label: PlaceLabel) =>
      placesApi.save({
        label,
        name: label === 'HOME' ? 'Home' : label === 'WORK' ? 'Work' : name.trim(),
        latitude: dropoff.latitude,
        longitude: dropoff.longitude,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['places'] }),
  });

  if (save.isSuccess) {
    return (
      <View className="flex-row items-center gap-1.5">
        <Ionicons name="checkmark-circle" size={16} color="#10B981" />
        <Text className="font-jakarta-semibold text-[13px] text-slate-600">Saved as {save.data.name}</Text>
      </View>
    );
  }
  if (!open) {
    return (
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={8} className="flex-row items-center gap-1.5 self-start">
        <Ionicons name="bookmark-outline" size={15} color="#B45309" />
        <Text className="font-jakarta-semibold text-[13px] text-amber-700">Save place</Text>
      </Pressable>
    );
  }

  const chip = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void, on = false) => (
    <Pressable
      key={label}
      onPress={onPress}
      disabled={save.isPending}
      accessibilityRole="button"
      className={`flex-row items-center gap-1.5 rounded-full border px-3 py-2 ${on ? 'border-brand-amber bg-amber-50' : 'border-slate-200 bg-white'}`}
    >
      <Ionicons name={icon} size={14} color="#0F1E36" />
      <Text className="font-jakarta-semibold text-[13px] text-brand-navy">{label}</Text>
    </Pressable>
  );

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap gap-2">
        {chip('Home', 'home-outline', () => save.mutate('HOME'))}
        {chip('Work', 'briefcase-outline', () => save.mutate('WORK'))}
        {chip('Other', 'bookmark-outline', () => setNaming(true), naming)}
      </View>
      {naming && (
        <View className="flex-row items-center gap-2">
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Name this place, e.g. Lola's house"
            placeholderTextColor="#94A3B8"
            maxLength={80}
            accessibilityLabel="Place name"
            className="h-11 flex-1 rounded-xl bg-slate-100 px-3 font-jakarta-medium text-[15px] text-brand-navy"
          />
          <Pressable
            onPress={() => save.mutate('OTHER')}
            disabled={name.trim() === '' || save.isPending}
            accessibilityRole="button"
            className={`h-11 items-center justify-center rounded-xl px-4 ${name.trim() === '' ? 'bg-slate-100' : 'bg-brand-navy'}`}
          >
            <Text className={`font-jakarta-bold text-[14px] ${name.trim() === '' ? 'text-slate-400' : 'text-white'}`}>Save</Text>
          </Pressable>
        </View>
      )}
      {save.error && <Text className="font-jakarta text-[13px] text-brand-crimson">{authErrorMessage(save.error)}</Text>}
    </View>
  );
}

export function FareEstimateSheet({
  fix,
  dropoff,
  dropoffName,
  saved = false,
  onCancel,
}: {
  fix: DeviceFix;
  dropoff: LatLng;
  dropoffName: string | null;
  /** True when the drop-off came from a saved place, so there is nothing to save. */
  saved?: boolean;
  onCancel: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('RIDE');
  const [items, setItems] = useState('');
  const [budget, setBudget] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [chosenService, setService] = useState<Service>('IRIDE');
  const errandKind = mode === 'RIDE' ? null : mode;
  // Errands are always a solo trip.
  const service: Service = errandKind ? 'IRIDE' : chosenService;
  // Start with the passenger's default (Account → Payment methods).
  const [payment, setPayment] = useState<PaymentMethod>(() => queryClient.getQueryData<Me>(['me'])?.preferences?.default_payment_method ?? 'CASH');
  const [baggage, setBaggage] = useState(false);
  // A landmark for the driver, as in JoyRide's notes: "blue gate beside the sari-sari store".
  const [note, setNote] = useState('');
  const [scheduling, setScheduling] = useState(false);
  const [upgrade, setUpgrade] = useState<Pick<PaymentUpgradeRequired, 'triggers' | 'options'> | null>(null);
  const [reward, setReward] = useState<RewardChoice>(null);
  const rewards = useQuery({ queryKey: ['rewards'], queryFn: rewardsApi.get, staleTime: 60_000 });

  // The fix changes every few meters; rounding it (about 11 m) keeps the estimate's query key
  // stable, so it is not refetched on every GPS update.
  const lat = Number(fix.latitude.toFixed(4));
  const lng = Number(fix.longitude.toFixed(4));
  // For pabili the chosen point is the store (the pickup) and the items come to the passenger.
  const toMe = errandKind === 'PABILI';
  const where = {
    pickup_latitude: toMe ? dropoff.latitude : lat,
    pickup_longitude: toMe ? dropoff.longitude : lng,
    dropoff_latitude: toMe ? lat : dropoff.latitude,
    dropoff_longitude: toMe ? lng : dropoff.longitude,
    booker_latitude: lat,
    booker_longitude: lng,
    gps_accuracy_meters: Math.ceil(fix.accuracy / 5) * 5,
    is_mock_gps: fix.mocked,
  };

  const estimate = useQuery({
    queryKey: ['fare-estimate', where, payment, errandKind],
    queryFn: () => passengerApi.fareEstimate({ ...where, payment_method: toMe ? 'CASH' : payment, errand_kind: errandKind ?? undefined }),
    // Keep the sheet on screen while a new payment method or GPS fix is re-priced.
    placeholderData: keepPreviousData,
    retry: false,
  });

  // One key per booking attempt: a retry after a timeout returns the same booking.
  const attemptKey = useRef<{ key: string; signature: string } | null>(null);
  const option = estimate.data?.options[service];
  const total = option?.quote?.total ?? 0;
  const chosenVoucher = reward?.kind === 'VOUCHER' ? rewards.data?.vouchers.find((v) => v.id === reward.id) : undefined;
  const rewardOff =
    reward?.kind === 'POINTS' && rewards.data ? pointsDiscount(rewards.data.points, total) : chosenVoucher ? (voucherDiscount(chosenVoucher, total) ?? 0) : 0;
  const errandFee = errandKind ? (estimate.data?.errands?.fees[errandKind] ?? 0) : 0;
  const maxBudget = estimate.data?.errands?.max_budget ?? 1000;
  const toPay = Math.max(0, Math.round((total - rewardOff + errandFee) * 100) / 100);
  const budgetValue = Number(budget.replace(/[^0-9.]/g, ''));
  const phoneOk = /^(\+?63|0)9\d{9}$/.test(recipientPhone.replace(/[\s-]/g, ''));
  const errandReady =
    !errandKind ||
    (items.trim().length >= 3 &&
      (errandKind === 'PABILI' ? budgetValue >= 1 && budgetValue <= maxBudget : recipientName.trim().length > 0 && phoneOk));
  const errandBody = errandKind
    ? {
        kind: errandKind,
        items: items.trim(),
        ...(errandKind === 'PABILI'
          ? { budget: budgetValue }
          : { recipient_name: recipientName.trim(), recipient_phone: recipientPhone.replace(/[\s-]/g, '') }),
      }
    : undefined;
  const effectivePayment: PaymentMethod = toMe ? 'CASH' : payment;

  const book = useMutation({
    mutationFn: () => {
      const body = {
        ...where,
        trip_type: option!.trip_type,
        payment_method: effectivePayment,
        has_baggage: errandKind ? false : baggage,
        pickup_note: note.trim() || undefined,
        ...(toMe ? { pickup_address: dropoffName ?? undefined } : { dropoff_address: dropoffName ?? undefined }),
        errand: errandBody,
        use_points: reward?.kind === 'POINTS' ? true : undefined,
        voucher_id: reward?.kind === 'VOUCHER' ? reward.id : undefined,
      };
      const signature = JSON.stringify(body);
      if (attemptKey.current?.signature !== signature) attemptKey.current = { key: newIdempotencyKey(), signature };
      return passengerApi.createBooking(body, attemptKey.current.key);
    },
    onSuccess: (res) => {
      attemptKey.current = null;
      if (reward) void queryClient.invalidateQueries({ queryKey: ['rewards'] });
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

  const bookError =
    book.error && !(isAxiosError(book.error) && (book.error.response?.data as { reason?: string })?.reason === 'PAYMENT_UPGRADE_REQUIRED')
      ? authErrorMessage(book.error)
      : null;

  return (
    <ScrollView
      className="max-h-[70%] rounded-t-3xl border border-slate-200 bg-white"
      contentContainerClassName="gap-4 p-4 pb-6"
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wide text-slate-500">{toMe ? 'Buy from' : 'Drop-off'}</Text>
          <Text className="text-base font-semibold text-brand-navy" numberOfLines={2}>
            {dropoffName ?? `Pinned point (${dropoff.latitude.toFixed(5)}, ${dropoff.longitude.toFixed(5)})`}
          </Text>
          {estimate.data && (
            <Text className="text-sm text-slate-500">
              {km(estimate.data.distance_meters)} straight line · {estimate.data.toda.name}
            </Text>
          )}
          {!saved && (
            <View className="mt-2">
              <SavePlace dropoff={dropoff} suggestedName={dropoffName} />
            </View>
          )}
        </View>
        <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
          <Text className="text-sm font-semibold text-brand-sky">Change</Text>
        </Pressable>
      </View>

      <View className="flex-row gap-2 rounded-2xl bg-slate-100 p-1" accessibilityRole="radiogroup" accessibilityLabel="What do you need?">
        {MODES.map((m) => {
          const on = mode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => setMode(m.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              aria-checked={on}
              className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2 ${on ? 'bg-white' : ''}`}
            >
              <Ionicons name={m.icon} size={16} color={on ? '#0F1E36' : '#64748B'} />
              <Text className={`font-jakarta-semibold text-[14px] ${on ? 'text-brand-navy' : 'text-slate-500'}`}>{m.label}</Text>
            </Pressable>
          );
        })}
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

          {errandKind ? (
            <View className="gap-3 rounded-2xl border-2 border-brand-emerald/60 p-3">
              <View className="flex-row items-center justify-between">
                <Text className="font-jakarta-semibold text-[15px] text-brand-navy">
                  {errandKind === 'PABILI' ? 'Your driver buys it and brings it to you' : 'Your driver brings your parcel to the drop-off'}
                </Text>
              </View>
              <Text className="text-xs text-slate-600">
                Solo trip {option?.quote ? peso(option.quote.total) : '—'} + errand fee {peso(errandFee)}. The driver takes a photo at pickup and at delivery.
              </Text>
              <View className="gap-1.5">
                <Text className="text-sm font-medium text-brand-navy">{errandKind === 'PABILI' ? 'What to buy' : 'What is the parcel?'}</Text>
                <TextInput
                  value={items}
                  onChangeText={setItems}
                  placeholder={errandKind === 'PABILI' ? 'e.g. Biogesic x10, 1 bottle of water' : 'e.g. Small box of documents'}
                  placeholderTextColor="#94A3B8"
                  maxLength={500}
                  multiline
                  accessibilityLabel={errandKind === 'PABILI' ? 'What to buy' : 'What is the parcel'}
                  className={inputClass}
                />
              </View>
              {errandKind === 'PABILI' ? (
                <View className="gap-1.5">
                  <Text className="text-sm font-medium text-brand-navy">Most you will pay for the items (₱)</Text>
                  <TextInput
                    value={budget}
                    onChangeText={setBudget}
                    keyboardType="decimal-pad"
                    placeholder={`Up to ${peso(maxBudget)}`}
                    placeholderTextColor="#94A3B8"
                    accessibilityLabel="Item budget in pesos"
                    className={inputClass}
                  />
                  <Text className="text-xs text-slate-500">
                    The driver pays the store and shows you the receipt. Pay them back in cash with the fare.
                  </Text>
                  {budgetValue > maxBudget && <Text className="text-xs text-brand-crimson">The most is {peso(maxBudget)}.</Text>}
                </View>
              ) : (
                <View className="gap-2">
                  <Text className="text-sm font-medium text-brand-navy">Who receives it</Text>
                  <TextInput
                    value={recipientName}
                    onChangeText={setRecipientName}
                    placeholder="Name"
                    placeholderTextColor="#94A3B8"
                    maxLength={120}
                    accessibilityLabel="Receiver's name"
                    className={inputClass}
                  />
                  <TextInput
                    value={recipientPhone}
                    onChangeText={setRecipientPhone}
                    keyboardType="phone-pad"
                    placeholder="Mobile number, e.g. 09171234567"
                    placeholderTextColor="#94A3B8"
                    accessibilityLabel="Receiver's mobile number"
                    className={inputClass}
                  />
                  {recipientPhone.trim() !== '' && !phoneOk && <Text className="text-xs text-brand-crimson">Enter a mobile number like 09171234567.</Text>}
                </View>
              )}
            </View>
          ) : (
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
          )}

          {option?.quote && <Breakdown quote={option.quote} />}

          {option?.quote && rewards.data && (
            <RewardPicker rewards={rewards.data} total={option.quote.total} todaId={estimate.data.toda.id} choice={reward} onChoose={setReward} />
          )}
          {(rewardOff > 0 || errandFee > 0) && (
            <View className="flex-row justify-between rounded-xl bg-emerald-50 px-3 py-2">
              <Text className="text-sm font-semibold text-emerald-800">
                {[rewardOff > 0 ? `Reward −${peso(rewardOff)}` : null, errandFee > 0 ? `Errand fee +${peso(errandFee)}` : null].filter(Boolean).join(' · ')}
              </Text>
              <Text className="text-sm font-semibold text-emerald-800">You pay {peso(toPay)}</Text>
            </View>
          )}

          {!errandKind && (
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <Text className="text-sm font-medium text-brand-navy">I have bags that need space</Text>
              <Text className="text-xs text-slate-500">
                {service === 'WERIDE' ? 'On a shared ride, big bags may take a seat.' : 'Your driver sees this before accepting.'}
              </Text>
            </View>
            <Switch
              value={baggage}
              onValueChange={setBaggage}
              accessibilityLabel="I have bags that need space"
              trackColor={{ true: '#F59E0B', false: '#CBD5E1' }}
            />
          </View>
          )}

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-brand-navy">Note for your driver (optional)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={toMe ? 'Store name, or where to find it' : "Landmark, gate colour, where you're waiting"}
              placeholderTextColor="#94A3B8"
              maxLength={200}
              multiline
              accessibilityLabel="Note for your driver"
              className="min-h-12 rounded-xl bg-slate-100 px-3 py-3 font-jakarta-medium text-[15px] text-brand-navy"
            />
            <Text className="text-xs text-slate-500">{toMe ? 'Your driver sees this with the store.' : 'Your driver sees this with your pickup.'}</Text>
          </View>

          <View className="gap-2">
            <Text className="text-sm font-medium text-brand-navy">Payment</Text>
            {toMe ? (
              <Text className="text-sm text-slate-600">Cash only for pabili, so the driver gets back what they paid for your items.</Text>
            ) : (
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
            )}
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
            label={
              option?.quote
                ? `Book ${errandKind === 'PABILI' ? 'pabili' : errandKind === 'PADALA' ? 'padala' : service === 'IRIDE' ? 'iRide' : 'weRide'} · ${peso(toPay)}${errandKind === 'PABILI' ? ' + items' : ''}`
                : 'Book'
            }
            busyLabel="Finding a tricycle"
            onPress={onBook}
            disabled={!option?.available || estimate.isPlaceholderData || !errandReady}
            busy={book.isPending}
          />
          {!errandKind && (
            <Pressable onPress={() => setScheduling(true)} accessibilityRole="button" className="flex-row items-center justify-center gap-2 py-2 active:opacity-70">
              <Ionicons name="calendar-outline" size={16} color="#0F1E36" />
              <Text className="font-jakarta-semibold text-[15px] text-brand-navy">Book for later or repeat</Text>
            </Pressable>
          )}
        </>
      ) : null}

      <ScheduleRideSheet
        visible={scheduling}
        onClose={() => setScheduling(false)}
        trip={{
          pickup_latitude: where.pickup_latitude,
          pickup_longitude: where.pickup_longitude,
          dropoff_latitude: dropoff.latitude,
          dropoff_longitude: dropoff.longitude,
          dropoff_address: dropoffName,
          pickup_note: note.trim() || null,
          has_baggage: baggage,
        }}
      />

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
