import {
  type AssistanceNeed,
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
  townNotOpen,
  useTheme,
  voucherDiscount,
} from '@itrike/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '@itrike/shared';

import { ScheduleRideSheet } from '../../components/ScheduleRideSheet';
import { TownComingSoon } from '../../components/TownComingSoon';
import { Tier2KycPromptModal } from '../../components/Tier2KycPromptModal';
import { type StringKey, useT, useTl } from '../../i18n';

type Service = 'IRIDE' | 'WERIDE';

/** Phase 27: help the passenger needs; a wheelchair needs iRide. Bags also mark the ride as having baggage. */
const HELP: { id: AssistanceNeed; label: StringKey; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'BAGGAGE', label: 'fare.help.baggage', icon: 'bag-handle-outline' },
  { id: 'WHEELCHAIR', label: 'help.wheelchair', icon: 'accessibility-outline' },
  { id: 'SENIOR', label: 'help.senior', icon: 'walk-outline' },
];

const SERVICES: { id: Service; name: string; badge: string; active: string }[] = [
  { id: 'IRIDE', name: 'iRide', badge: 'bg-primary text-on-primary', active: 'border-primary' },
  { id: 'WERIDE', name: 'weRide', badge: 'bg-brand-sky text-white', active: 'border-brand-sky' },
];

/** Phase 24: a ride, or the driver buys something (pabili) or carries a parcel (padala). */
export type Mode = 'RIDE' | ErrandKind;
const MODES: { id: Mode; label: StringKey; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'RIDE', label: 'fare.mode.ride', icon: 'person-outline' },
  { id: 'PABILI', label: 'fare.mode.pabili', icon: 'bag-handle-outline' },
  { id: 'PADALA', label: 'fare.mode.padala', icon: 'cube-outline' },
];

const inputClass = 'min-h-12 rounded-xl bg-surface-3 px-3 py-3 font-jakarta-medium text-[15px] text-ink';

const PAYMENTS: { id: PaymentMethod; label: string | StringKey }[] = [
  { id: 'CASH', label: 'common.cash' },
  { id: 'PITAKA', label: 'Pitaka' },
  { id: 'GCASH', label: 'GCash' },
  { id: 'MAYA', label: 'Maya' },
];

const peso = (n: number) => `₱${n.toFixed(2)}`;
const km = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

function Breakdown({ quote }: { quote: FareQuote }) {
  const t = useT();
  const rows: [string, number][] = [
    [t('fare.base'), quote.base_fare],
    [t('fare.distance', { km: km(quote.distance_meters) }), quote.excess_fare],
  ];
  if (quote.peak_surcharge > 0) rows.push([t('fare.rushRow', { x: quote.peak_multiplier.toFixed(2) }), quote.peak_surcharge]);
  if (quote.night_differential > 0) rows.push([t('fare.night'), quote.night_differential]);
  if (quote.discount_amount > 0) rows.push([t('fare.discountRow', { type: quote.discount_type ?? '' }), -quote.discount_amount]);

  return (
    <View className="gap-1.5 rounded-xl bg-surface-2 p-3">
      {rows.map(([label, amount]) => (
        <View key={label} className="flex-row justify-between">
          <Text className="text-sm text-ink-3">{label}</Text>
          <Text className={`text-sm ${amount < 0 ? 'text-brand-emerald' : 'text-ink-2'}`}>{amount < 0 ? `−${peso(-amount)}` : peso(amount)}</Text>
        </View>
      ))}
      <View className="mt-1 flex-row justify-between border-t border-line pt-2">
        <Text className="text-base font-semibold text-ink">{t('fare.total')}</Text>
        <Text className="text-base font-semibold text-ink">{peso(quote.total)}</Text>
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
  const t = useT();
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
      className={`rounded-full border px-3 py-2 ${on ? 'border-primary bg-primary' : 'border-line bg-surface'}`}
    >
      <Text className={`font-jakarta-semibold text-[13px] ${on ? 'text-on-primary' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );

  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">{t('fare.rewards')}</Text>
      <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel={t('fare.rewards.use')}>
        {chip('none', t('fare.rewards.none'), choice === null, () => onChoose(null))}
        {points > 0 && chip('points', t('fare.rewards.points', { off: peso(points) }), choice?.kind === 'POINTS', () => onChoose({ kind: 'POINTS' }))}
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
  const t = useT();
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
        <Ionicons name="checkmark-circle" size={16} className="text-primary" />
        <Text className="font-jakarta-semibold text-[13px] text-ink-3">{t('fare.saved', { name: save.data.name })}</Text>
      </View>
    );
  }
  if (!open) {
    return (
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={8} className="flex-row items-center gap-1.5 self-start">
        <Ionicons name="bookmark-outline" size={15} className="text-gold-icon" />
        <Text className="font-jakarta-semibold text-[13px] text-gold-icon">{t('fare.savePlace')}</Text>
      </Pressable>
    );
  }

  const chip = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void, on = false) => (
    <Pressable
      key={label}
      onPress={onPress}
      disabled={save.isPending}
      accessibilityRole="button"
      className={`flex-row items-center gap-1.5 rounded-full border px-3 py-2 ${on ? 'border-gold bg-gold-tint' : 'border-line bg-surface'}`}
    >
      <Ionicons name={icon} size={14} className="text-ink" />
      <Text className="font-jakarta-semibold text-[13px] text-ink">{label}</Text>
    </Pressable>
  );

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap gap-2">
        {chip(t('fare.place.home'), 'home-outline', () => save.mutate('HOME'))}
        {chip(t('fare.place.work'), 'briefcase-outline', () => save.mutate('WORK'))}
        {chip(t('fare.place.other'), 'bookmark-outline', () => setNaming(true), naming)}
      </View>
      {naming && (
        <View className="flex-row items-center gap-2">
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('fare.place.namePlaceholder')}
            placeholderTextColor="#94A3B8"
            maxLength={80}
            accessibilityLabel={t('fare.place.name')}
            className="h-11 flex-1 rounded-xl bg-surface-3 px-3 font-jakarta-medium text-[15px] text-ink"
          />
          <Pressable
            onPress={() => save.mutate('OTHER')}
            disabled={name.trim() === '' || save.isPending}
            accessibilityRole="button"
            className={`h-11 items-center justify-center rounded-xl px-4 ${name.trim() === '' ? 'bg-surface-3' : 'bg-primary'}`}
          >
            <Text className={`font-jakarta-bold text-[14px] ${name.trim() === '' ? 'text-faint' : 'text-on-primary'}`}>{t('common.save')}</Text>
          </Pressable>
        </View>
      )}
      {save.error && <Text className="font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{authErrorMessage(save.error)}</Text>}
    </View>
  );
}

export function FareEstimateSheet({
  fix,
  dropoff,
  dropoffName,
  saved = false,
  initialMode = 'RIDE',
  onCancel,
}: {
  fix: DeviceFix;
  dropoff: LatLng;
  dropoffName: string | null;
  /** True when the drop-off came from a saved place, so there is nothing to save. */
  saved?: boolean;
  /** The service picked on the home screen (Ride, Pabili or Padala); it can still be changed here. */
  initialMode?: Mode;
  onCancel: () => void;
}) {
  const router = useRouter();
  const t = useT();
  const tl = useTl();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const prefs = queryClient.getQueryData<Me>(['me'])?.preferences;
  // Phase 27: simple mode keeps to one ride type and the basics.
  const simple = prefs?.simple_mode ?? false;
  const [mode, setMode] = useState<Mode>(simple ? 'RIDE' : initialMode);
  const [items, setItems] = useState('');
  const [budget, setBudget] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [chosenService, setService] = useState<Service>('IRIDE');
  // Start with the help saved under Settings; it can change per ride.
  const [help, setHelp] = useState<AssistanceNeed[]>(() => prefs?.assistance_needs ?? []);
  const wheelchair = help.includes('WHEELCHAIR');
  const errandKind = mode === 'RIDE' ? null : mode;
  // Phase 46.3: how many will ride. It does not change the fare.
  const [people, setPeople] = useState(1);
  // Start with the passenger's default (Account → Payment methods).
  const [payment, setPayment] = useState<PaymentMethod>(() => prefs?.default_payment_method ?? 'CASH');
  const baggage = help.includes('BAGGAGE');
  const toggleHelp = (id: AssistanceNeed) => setHelp((h) => (h.includes(id) ? h.filter((x) => x !== id) : [...h, id]));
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
  // The town's limit; an older server does not send it, and then the app does not ask.
  const maxPeople = estimate.data?.max_passengers;
  const riding = maxPeople ? Math.min(people, maxPeople) : undefined;
  const group = (riding ?? 1) > 1;
  // Errands are always a solo trip, and so is a wheelchair, a group (weRide is one seat) or simple mode.
  const service: Service = errandKind || wheelchair || group || simple ? 'IRIDE' : chosenService;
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
  // Phase 33.3: GCash and Maya show only when the server has a payment gateway connected.
  const online = estimate.data?.online_payment?.available ?? false;
  // Phase 45.5: Pitaka shows when it is on and not paused.
  const pitaka = estimate.data?.pitaka;
  const usable = (m: PaymentMethod) => (m === 'CASH' ? true : m === 'PITAKA' ? !!pitaka?.available && !pitaka.is_frozen : online);
  const chosen: PaymentMethod = !estimate.data || usable(payment) ? payment : 'CASH';
  const effectivePayment: PaymentMethod = toMe ? 'CASH' : chosen;
  const pitakaBalance = pitaka?.balance ?? 0;
  const pitakaShort = effectivePayment === 'PITAKA' && !!option?.quote && toPay > pitakaBalance + 0.001;

  const book = useMutation({
    mutationFn: () => {
      const body = {
        ...where,
        trip_type: option!.trip_type,
        payment_method: effectivePayment,
        has_baggage: errandKind ? false : baggage,
        passenger_count: errandKind ? undefined : riding,
        assistance: errandKind || help.length === 0 ? undefined : help,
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
      if (effectivePayment === 'PITAKA') void queryClient.invalidateQueries({ queryKey: ['pitaka'] });
      queryClient.setQueryData(['booking', res.booking.id], { booking: res.booking, dispatch: res.dispatch });
      router.push({ pathname: '/booking/[id]', params: { id: res.booking.id } });
    },
    onError: (e) => {
      const data = isAxiosError(e) ? (e.response?.data as Partial<PaymentUpgradeRequired> | undefined) : undefined;
      if (data?.reason === 'PAYMENT_UPGRADE_REQUIRED') setUpgrade({ triggers: data.triggers ?? [], options: data.options ?? [] });
      // Off, paused or spent since the estimate: show what Pitaka has now.
      else if ((data?.reason as string | undefined)?.startsWith('PITAKA_')) void queryClient.invalidateQueries({ queryKey: ['fare-estimate'] });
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
      className="max-h-[70%] rounded-t-3xl border border-line bg-surface"
      contentContainerClassName="gap-4 p-4 pb-6"
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{toMe ? t('fare.buyFrom') : t('fare.dropoff')}</Text>
          <Text className="text-base font-semibold text-ink" numberOfLines={2}>
            {dropoffName ?? t('fare.pinned', { lat: dropoff.latitude.toFixed(5), lng: dropoff.longitude.toFixed(5) })}
          </Text>
          {estimate.data && (
            <Text className="text-sm text-muted">
              {[
                t('fare.straightLine', { km: km(estimate.data.distance_meters) }),
                estimate.data.trip_minutes ? t('fare.minutes', { n: estimate.data.trip_minutes }) : null,
                estimate.data.toda.name,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          )}
          {!saved && (
            <View className="mt-2">
              <SavePlace dropoff={dropoff} suggestedName={dropoffName} />
            </View>
          )}
        </View>
        <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
          <Text className="text-sm font-semibold text-primary">{t('fare.change')}</Text>
        </Pressable>
      </View>

      {!simple && (
      <View className="flex-row gap-2 rounded-2xl bg-surface-3 p-1" accessibilityRole="radiogroup" accessibilityLabel={t('fare.mode.label')}>
        {MODES.map((m) => {
          const on = mode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => setMode(m.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              aria-checked={on}
              className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2 ${on ? 'bg-surface' : ''}`}
            >
              <Ionicons name={m.icon} size={16} className={on ? 'text-ink' : 'text-muted'} />
              <Text className={`font-jakarta-semibold text-[14px] ${on ? 'text-ink' : 'text-muted'}`}>{t(m.label)}</Text>
            </Pressable>
          );
        })}
      </View>
      )}

      {estimate.isLoading ? (
        <View className="items-center py-6">
          <ActivityIndicator color={colors.primary} accessibilityLabel={t('fare.loading')} />
        </View>
      ) : townNotOpen(estimate.error) ? (
        <TownComingSoon town={townNotOpen(estimate.error)!} />
      ) : estimate.error ? (
        <>
          <ErrorBox message={authErrorMessage(estimate.error)} />
          <PrimaryButton tone="emerald" label={t('common.tryAgain')} onPress={() => estimate.refetch()} />
        </>
      ) : estimate.data ? (
        <>
          {estimate.data.peak.active && (
            <View className="flex-row items-center gap-2 rounded-xl border border-gold/50 bg-gold-tint px-3 py-2" accessibilityRole="alert">
              <Text className="text-base">⚡</Text>
              <Text className="flex-1 text-sm text-ink">{t('fare.rush', { x: estimate.data.peak.multiplier.toFixed(2) })}</Text>
            </View>
          )}

          {errandKind ? (
            <View className="gap-3 rounded-2xl border-2 border-primary/40 p-3">
              <View className="flex-row items-center gap-3">
                <View className="size-9 items-center justify-center rounded-xl bg-gold-tint">
                  <Ionicons name={errandKind === 'PABILI' ? 'bag-handle-outline' : 'cube-outline'} size={18} className="text-gold-icon" />
                </View>
                <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">
                  {errandKind === 'PABILI' ? t('fare.pabili.title') : t('fare.padala.title')}
                </Text>
              </View>
              <Text className="text-xs text-ink-3">
                {t('fare.errand.fee', { trip: option?.quote ? peso(option.quote.total) : '—', fee: peso(errandFee) })}
              </Text>
              <View className="gap-1.5">
                <Text className="text-sm font-medium text-ink">{errandKind === 'PABILI' ? t('fare.pabili.what') : t('fare.padala.what')}</Text>
                <TextInput
                  value={items}
                  onChangeText={setItems}
                  placeholder={errandKind === 'PABILI' ? t('fare.pabili.placeholder') : t('fare.padala.placeholder')}
                  placeholderTextColor="#94A3B8"
                  maxLength={500}
                  multiline
                  accessibilityLabel={errandKind === 'PABILI' ? t('fare.pabili.what') : t('fare.padala.what')}
                  className={inputClass}
                />
              </View>
              {errandKind === 'PABILI' ? (
                <View className="gap-1.5">
                  <Text className="text-sm font-medium text-ink">{t('fare.pabili.budget')}</Text>
                  <TextInput
                    value={budget}
                    onChangeText={setBudget}
                    keyboardType="decimal-pad"
                    placeholder={t('fare.pabili.upTo', { max: peso(maxBudget) })}
                    placeholderTextColor="#94A3B8"
                    accessibilityLabel={t('fare.pabili.budget')}
                    className={inputClass}
                  />
                  <Text className="text-xs text-muted">
                    {t('fare.pabili.how')}
                  </Text>
                  {budgetValue > maxBudget && <Text className="text-xs text-brand-crimson dark:text-red-400">{t('fare.pabili.max', { max: peso(maxBudget) })}</Text>}
                </View>
              ) : (
                <View className="gap-2">
                  <Text className="text-sm font-medium text-ink">{t('fare.padala.who')}</Text>
                  <TextInput
                    value={recipientName}
                    onChangeText={setRecipientName}
                    placeholder={t('fare.padala.name')}
                    placeholderTextColor="#94A3B8"
                    maxLength={120}
                    accessibilityLabel={t('fare.padala.name')}
                    className={inputClass}
                  />
                  <TextInput
                    value={recipientPhone}
                    onChangeText={setRecipientPhone}
                    keyboardType="phone-pad"
                    placeholder={t('fare.padala.phone')}
                    placeholderTextColor="#94A3B8"
                    accessibilityLabel={t('fare.padala.phone')}
                    className={inputClass}
                  />
                  {recipientPhone.trim() !== '' && !phoneOk && <Text className="text-xs text-brand-crimson dark:text-red-400">{t('fare.padala.phoneError')}</Text>}
                </View>
              )}
            </View>
          ) : (
          <>
          {!!maxPeople && maxPeople > 1 && (
            <View className="gap-2">
              <Text className="text-sm font-medium text-ink">{t('fare.people')}</Text>
              <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel={t('fare.people')}>
                {Array.from({ length: maxPeople }, (_, i) => i + 1).map((n) => {
                  const on = riding === n;
                  return (
                    <Pressable
                      key={n}
                      onPress={() => setPeople(n)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      aria-checked={on}
                      accessibilityLabel={n === 1 ? t('fare.people.one') : t('fare.people.n', { n })}
                      className={`min-h-11 flex-1 items-center justify-center rounded-xl border ${on ? 'border-primary bg-primary' : 'border-line-strong bg-surface'}`}
                    >
                      <Text className={`font-jakarta-semibold text-[15px] ${on ? 'text-on-primary' : 'text-ink'}`}>{n}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text className="text-xs text-muted">{t('fare.people.sub', { max: maxPeople })}</Text>
            </View>
          )}
          <View className="flex-row gap-3" accessibilityRole="radiogroup" accessibilityLabel={t('fare.rideType')}>
            {SERVICES.filter((s) => !simple || s.id === 'IRIDE').map((s) => {
              const o = estimate.data!.options[s.id];
              const selected = service === s.id;
              const blocked = s.id === 'WERIDE' && (wheelchair || group);
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setService(s.id)}
                  disabled={!o.available || blocked}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, disabled: !o.available || blocked }}
                  aria-checked={selected}
                  className={`flex-1 gap-1 rounded-2xl border-2 p-3 ${selected ? s.active : 'border-line'} ${o.available && !blocked ? '' : 'opacity-50'}`}
                >
                  <View className="flex-row items-center justify-between">
                    <Text className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.badge}`}>{s.name}</Text>
                    <Text className="text-base font-semibold text-ink">{o.quote ? peso(o.quote.total) : '—'}</Text>
                  </View>
                  <Text className="text-xs text-ink-3">{blocked
                      ? t(wheelchair ? 'fare.wheelchairSolo' : 'fare.groupSolo')
                      : !o.available
                        ? t('fare.unavailable')
                        : s.id === 'IRIDE'
                          ? t('fare.iride.note')
                          : o.trip_type === 'WERIDE'
                            ? t('fare.weride.terminal', { terminal: estimate.data!.terminal.name })
                            : t('fare.weride.shared')}</Text>
                </Pressable>
              );
            })}
          </View>
          </>
          )}

          {option?.quote && !simple && <Breakdown quote={option.quote} />}

          {option?.quote && rewards.data && !simple && (
            <RewardPicker rewards={rewards.data} total={option.quote.total} todaId={estimate.data.toda.id} choice={reward} onChoose={setReward} />
          )}
          {(rewardOff > 0 || errandFee > 0) && (
            <View className="flex-row justify-between rounded-xl bg-primary/10 px-3 py-2">
              <Text className="text-sm font-semibold text-primary">
                {[rewardOff > 0 ? t('fare.rewardOff', { off: peso(rewardOff) }) : null, errandFee > 0 ? t('fare.errandFee', { fee: peso(errandFee) }) : null].filter(Boolean).join(' · ')}
              </Text>
              <Text className="text-sm font-semibold text-primary">{t('fare.youPay', { total: peso(toPay) })}</Text>
            </View>
          )}

          {!errandKind && (
            <View className="gap-2">
              <Text className="text-sm font-medium text-ink">{t('fare.help.title')}</Text>
              <View className="flex-row flex-wrap gap-2">
                {HELP.map((h) => {
                  const on = help.includes(h.id);
                  return (
                    <Pressable
                      key={h.id}
                      onPress={() => toggleHelp(h.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      aria-checked={on}
                      className={`min-h-11 flex-row items-center gap-1.5 rounded-full border px-3 py-2 ${on ? 'border-primary bg-primary' : 'border-line-strong bg-surface'}`}
                    >
                      <Ionicons name={h.icon} size={16} className={on ? 'text-on-primary' : 'text-ink'} />
                      <Text className={`font-jakarta-semibold text-[13px] ${on ? 'text-on-primary' : 'text-ink'}`}>{t(h.label)}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text className="text-xs text-muted">
                {help.length > 0 ? t('fare.help.matched') : service === 'WERIDE' ? t('fare.help.weride') : t('fare.help.sub')}
              </Text>
            </View>
          )}

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-ink">{t('fare.note')}</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={toMe ? t('fare.note.store') : t('fare.note.placeholder')}
              placeholderTextColor="#94A3B8"
              maxLength={200}
              multiline
              accessibilityLabel={t('fare.note')}
              className="min-h-12 rounded-xl bg-surface-3 px-3 py-3 font-jakarta-medium text-[15px] text-ink"
            />
            <Text className="text-xs text-muted">{toMe ? t('fare.note.storeSub') : t('fare.note.sub')}</Text>
          </View>

          <View className="gap-2">
            <Text className="text-sm font-medium text-ink">{t('fare.payment')}</Text>
            {toMe ? (
              <Text className="text-sm text-ink-3">{t('fare.payment.pabili')}</Text>
            ) : (
            <>
            <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel={t('fare.payment')}>
              {PAYMENTS.filter((p) => usable(p.id)).map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => setPayment(p.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: chosen === p.id }}
                  aria-checked={chosen === p.id}
                  className={`flex-1 items-center rounded-xl border py-2.5 ${chosen === p.id ? 'border-primary bg-primary' : 'border-line-strong'}`}
                >
                  <Text className={`text-sm font-semibold ${chosen === p.id ? 'text-on-primary' : 'text-ink'}`}>{p.label === 'common.cash' ? t('common.cash') : p.label}</Text>
                </Pressable>
              ))}
            </View>
            {(chosen === 'GCASH' || chosen === 'MAYA') && <Text className="text-xs text-muted">{t('fare.payment.online')}</Text>}
            {chosen === 'PITAKA' && !pitakaShort && (
              <Text className="text-xs text-muted">{tl('You have {balance}. The fare is set aside now and given back if the ride is cancelled.', { balance: peso(pitakaBalance) })}</Text>
            )}
            {pitakaShort && (
              <View className="flex-row items-center gap-3 rounded-xl bg-gold-tint px-3 py-2.5" accessibilityRole="alert">
                <Text className="flex-1 text-sm text-ink">{tl('You have {balance} in Pitaka. Top up, or pay another way.', { balance: peso(pitakaBalance) })}</Text>
                <Pressable onPress={() => router.push('/me/pitaka')} accessibilityRole="button" hitSlop={8}>
                  <Text className="text-sm font-semibold text-primary">{tl('Open Pitaka')}</Text>
                </Pressable>
              </View>
            )}
            </>
            )}
          </View>

          {needsUpgrade && (
            <Pressable
              onPress={() => setUpgrade({ triggers: estimate.data!.payment.triggers, options: estimate.data!.payment.options })}
              accessibilityRole="button"
              className="rounded-xl border border-brand-sky/40 bg-brand-sky/10 p-3"
            >
              <Text className="text-sm text-ink">{t('fare.upgrade')}</Text>
            </Pressable>
          )}

          <ErrorBox message={bookError} />
          <PrimaryButton tone="emerald"
            label={
              option?.quote
                ? t(errandKind === 'PABILI' ? 'fare.book.pabili' : 'fare.book', {
                    what: errandKind === 'PADALA' ? 'padala' : service === 'IRIDE' ? 'iRide' : 'weRide',
                    total: peso(toPay),
                  })
                : t('fare.book.plain')
            }
            busyLabel={t('fare.finding')}
            onPress={onBook}
            disabled={!option?.available || estimate.isPlaceholderData || !errandReady || pitakaShort}
            busy={book.isPending}
          />
          {!errandKind && !simple && (
            <Pressable onPress={() => setScheduling(true)} accessibilityRole="button" className="flex-row items-center justify-center gap-2 py-2 active:opacity-70">
              <Ionicons name="calendar-outline" size={16} className="text-ink" />
              <Text className="font-jakarta-semibold text-[15px] text-ink">{t('fare.later')}</Text>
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
          passenger_count: riding,
          assistance: help,
        }}
      />

      <Tier2KycPromptModal
        visible={!!upgrade}
        triggers={upgrade?.triggers ?? []}
        options={(upgrade?.options ?? [])
          .map((o) => (o.payment_methods ? { ...o, payment_methods: o.payment_methods.filter(usable) } : o))
          .filter((o) => o.action !== 'SWITCH_TO_DIGITAL_PREPAYMENT' || (o.payment_methods?.length ?? 0) > 0)}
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
