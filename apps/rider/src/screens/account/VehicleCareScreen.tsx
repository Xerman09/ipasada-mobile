import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, driverApi, type VehicleCareItem } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { Text } from '@itrike/shared';

import { Badge, Empty, Page, peso, Pill, Section, shortDate } from '../../components/account/RiderUI';
import { msg, useTl } from '../../i18n';

const input = 'rounded-xl border border-ink/15 px-4 py-3 font-jakarta text-base text-ink';

const STATE: Record<VehicleCareItem['state'], { label: string; tone: 'neutral' | 'amber' | 'emerald' | 'crimson' }> = {
  UNSET: { label: msg('Not set'), tone: 'neutral' },
  OK: { label: 'OK', tone: 'emerald' },
  SOON: { label: msg('Due soon'), tone: 'amber' },
  OVERDUE: { label: msg('Overdue'), tone: 'crimson' },
};

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(/,/g, '')));
const km = (n: number) => `${n.toLocaleString('en-PH')} km`;

/** "Due Jan 31 or at 11,500 km", "Overdue by 3 days", or how to start. */
function dueLine(i: VehicleCareItem): string {
  if (i.state === 'UNSET') return i.kind === 'REGISTRATION' ? 'Set your next registration date.' : 'Tap Done today after your next change, or set when it was last done.';
  const parts: string[] = [];
  if (i.days_left != null && i.due_on) {
    parts.push(i.days_left < 0 ? `${-i.days_left} day${i.days_left === -1 ? '' : 's'} overdue` : i.days_left === 0 ? 'Due today' : `Due ${shortDate(i.due_on)}`);
  }
  if (i.km_left != null && i.due_km != null) parts.push(i.km_left < 0 ? `${km(-i.km_left)} past due` : `${km(i.km_left)} to go`);
  return parts.join(' · ');
}

function everyLine(i: VehicleCareItem): string | null {
  const parts = [i.every_days ? `every ${i.every_days} days` : null, i.every_km ? `every ${km(i.every_km)}` : null].filter(Boolean);
  const last = i.last_done_on ? `Last done ${shortDate(i.last_done_on)}${i.last_done_km != null ? ` at ${km(i.last_done_km)}` : ''}` : null;
  return [parts.length ? parts.join(' or ') : null, last].filter(Boolean).join(' · ') || null;
}

/** One reminder; tap to change how often, when it was last done, or mark it done today. */
function CareRow({ item, last, latestKm }: { item: VehicleCareItem; last: boolean; latestKm: number | null }) {
  const tl = useTl();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [everyDays, setEveryDays] = useState(item.every_days?.toString() ?? '');
  const [everyKm, setEveryKm] = useState(item.every_km?.toString() ?? '');
  const [lastDone, setLastDone] = useState(item.last_done_on ?? '');
  const [dueOn, setDueOn] = useState(item.fixed_due_on ?? '');
  const [odometer, setOdometer] = useState(latestKm?.toString() ?? '');
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['vehicle-care'] });
  const registration = item.kind === 'REGISTRATION';

  const save = useMutation({
    mutationFn: () =>
      driverApi.updateCareItem(
        item.id,
        registration
          ? { due_on: dueOn.trim() || null }
          : { every_days: num(everyDays), every_km: num(everyKm), last_done_on: lastDone.trim() || null, last_done_km: item.last_done_km },
      ),
    onSuccess: () => {
      setOpen(false);
      void refresh();
    },
  });
  const done = useMutation({
    mutationFn: () => driverApi.careDone(item.id, registration ? { due_on: dueOn.trim() || null } : { odometer_km: num(odometer) }),
    onSuccess: () => {
      setOpen(false);
      void refresh();
    },
  });
  const remove = useMutation({ mutationFn: () => driverApi.removeCareItem(item.id), onSuccess: () => void refresh() });
  const error = save.error ?? done.error ?? remove.error;
  const s = STATE[item.state];

  return (
    <View className={last ? '' : 'border-b border-ink/10'}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} className="gap-1 px-4 py-3.5">
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">{item.label}</Text>
          <Badge label={tl(s.label)} tone={s.tone} />
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} className="text-muted" />
        </View>
        <Text className="font-jakarta text-[13px] text-ink-2">{dueLine(item)}</Text>
        {everyLine(item) ? <Text className="font-jakarta text-[12px] text-faint">{everyLine(item)}</Text> : null}
      </Pressable>

      {open && (
        <View className="gap-3 px-4 pb-4">
          {registration ? (
            <TextInput value={dueOn} onChangeText={setDueOn} placeholder={tl('Next registration date, e.g. 2027-03-15')} placeholderTextColor="#64748B" accessibilityLabel={tl('Next registration date')} className={input} />
          ) : (
            <>
              <View className="flex-row gap-2">
                <TextInput value={everyDays} onChangeText={setEveryDays} keyboardType="number-pad" placeholder={tl('Every … days')} placeholderTextColor="#64748B" accessibilityLabel={tl('Every how many days')} className={`${input} flex-1`} />
                <TextInput value={everyKm} onChangeText={setEveryKm} keyboardType="number-pad" placeholder={tl('Every … km')} placeholderTextColor="#64748B" accessibilityLabel={tl('Every how many kilometres')} className={`${input} flex-1`} />
              </View>
              <TextInput value={lastDone} onChangeText={setLastDone} placeholder={tl('Last done, e.g. 2026-11-15')} placeholderTextColor="#64748B" accessibilityLabel={tl('Date last done')} className={input} />
              <TextInput value={odometer} onChangeText={setOdometer} keyboardType="number-pad" placeholder={tl('Odometer now (km, optional)')} placeholderTextColor="#64748B" accessibilityLabel={tl('Odometer reading now')} className={input} />
            </>
          )}
          {error ? <Text className="font-jakarta text-[13px] text-red-600 dark:text-red-300">{authErrorMessage(error)}</Text> : null}
          <Pill label={done.isPending ? tl('Saving…') : registration ? tl('Renewed today') : tl('Done today')} onPress={() => done.mutate()} disabled={done.isPending} />
          <Pill label={save.isPending ? tl('Saving…') : tl('Save changes')} onPress={() => save.mutate()} disabled={save.isPending} variant="secondary" />
          {item.kind === 'OTHER' && <Pill label={tl('Remove reminder')} onPress={() => remove.mutate()} disabled={remove.isPending} variant="danger" />}
        </View>
      )}
    </View>
  );
}

/**
 * Tricycle care (Phase 22): oil change, brakes, tires and registration reminders, plus a simple
 * fuel log. Reminders also come as a push notification three days (or 100 km) before.
 */
export function VehicleCareScreen() {
  const tl = useTl();
  const queryClient = useQueryClient();
  const care = useQuery({ queryKey: ['vehicle-care'], queryFn: driverApi.vehicleCare });
  const [day, setDay] = useState<0 | 1>(0);
  const [liters, setLiters] = useState('');
  const [amount, setAmount] = useState('');
  const [odometer, setOdometer] = useState('');
  const [label, setLabel] = useState('');
  const [labelDays, setLabelDays] = useState('');
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['vehicle-care'] });

  const addFuel = useMutation({
    mutationFn: () => {
      const d = new Date();
      d.setDate(d.getDate() - day);
      return driverApi.addFuel({ filled_on: ymd(d), liters: num(liters) ?? 0, amount: num(amount) ?? 0, odometer_km: num(odometer) });
    },
    onSuccess: () => {
      setLiters('');
      setAmount('');
      setOdometer('');
      void refresh();
    },
  });
  const removeFuel = useMutation({ mutationFn: driverApi.removeFuel, onSuccess: () => void refresh() });
  const addItem = useMutation({
    mutationFn: () => driverApi.addCareItem({ label: label.trim(), every_days: num(labelDays) }),
    onSuccess: () => {
      setLabel('');
      setLabelDays('');
      void refresh();
    },
  });

  if (care.isLoading) {
    return (
      <Page>
        <ActivityIndicator color="#F59E0B" size="large" />
      </Page>
    );
  }
  if (care.isError || !care.data) {
    return (
      <Page>
        <Empty icon="cloud-offline-outline" title={tl('Couldn’t load tricycle care')} body={authErrorMessage(care.error)} />
      </Page>
    );
  }
  const { items, fuel, fuel_logs: logs } = care.data;

  return (
    <Page>
      <Section title={tl('Reminders')} footer={tl('We remind you three days (or 100 km) before each one is due. Distance comes from the odometer readings in your fuel log.')}>
        {items.map((item, i) => (
          <CareRow key={`${item.id}:${item.last_done_on}:${item.fixed_due_on}:${item.every_days}:${item.every_km}`} item={item} last={i === items.length - 1} latestKm={fuel.latest_km} />
        ))}
      </Section>

      <Section title={tl('Add your own reminder')}>
        <View className="gap-3 p-4">
          <TextInput value={label} onChangeText={setLabel} maxLength={60} placeholder={tl('e.g. Chain and sprocket')} placeholderTextColor="#64748B" accessibilityLabel={tl('Reminder name')} className={input} />
          <TextInput value={labelDays} onChangeText={setLabelDays} keyboardType="number-pad" placeholder={tl('Every … days')} placeholderTextColor="#64748B" accessibilityLabel={tl('Every how many days')} className={input} />
          {addItem.error ? <Text className="font-jakarta text-[13px] text-red-600 dark:text-red-300">{authErrorMessage(addItem.error)}</Text> : null}
          <Pill label={addItem.isPending ? tl('Adding…') : tl('Add reminder')} onPress={() => addItem.mutate()} disabled={addItem.isPending || label.trim() === ''} variant="secondary" />
        </View>
      </Section>

      <View className="flex-row gap-3">
        {[
          ['Fuel this month', peso(fuel.month_spent)],
          ['Litres', fuel.month_liters.toFixed(1)],
          ['km per litre', fuel.km_per_liter != null ? fuel.km_per_liter.toFixed(1) : '—'],
        ].map(([k, v]) => (
          <View key={k} className="flex-1 gap-1 rounded-2xl border border-ink/10 bg-surface p-3">
            <Text className="font-jakarta text-[12px] text-muted">{k}</Text>
            <Text className="font-jakarta-bold text-[17px] text-ink">{v}</Text>
          </View>
        ))}
      </View>

      <Section title={tl('Log a fill-up')} footer={tl('Add the odometer reading to see km per litre and distance-based reminders.')}>
        <View className="gap-3 p-4">
          <View className="flex-row gap-2" accessibilityRole="tablist">
            {(['Today', 'Yesterday'] as const).map((l, d) => (
              <Pressable
                key={l}
                onPress={() => setDay(d as 0 | 1)}
                accessibilityRole="tab"
                accessibilityState={{ selected: day === d }}
                className={`h-10 flex-1 items-center justify-center rounded-full ${day === d ? 'bg-brand-amber' : 'border border-ink/15'}`}
              >
                <Text className={`font-jakarta-bold text-[14px] ${day === d ? 'text-brand-navy' : 'text-ink-2'}`}>{l}</Text>
              </Pressable>
            ))}
          </View>
          <View className="flex-row gap-2">
            <TextInput value={liters} onChangeText={setLiters} keyboardType="decimal-pad" placeholder={tl('Litres')} placeholderTextColor="#64748B" accessibilityLabel={tl('Litres')} className={`${input} flex-1`} />
            <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={tl('Paid (₱)')} placeholderTextColor="#64748B" accessibilityLabel={tl('Amount paid in pesos')} className={`${input} flex-1`} />
          </View>
          <TextInput value={odometer} onChangeText={setOdometer} keyboardType="number-pad" placeholder={tl('Odometer (km, optional)')} placeholderTextColor="#64748B" accessibilityLabel={tl('Odometer reading')} className={input} />
          {addFuel.error ? <Text className="font-jakarta text-[13px] text-red-600 dark:text-red-300">{authErrorMessage(addFuel.error)}</Text> : null}
          <Pill label={addFuel.isPending ? tl('Saving…') : tl('Save fill-up')} onPress={() => addFuel.mutate()} disabled={addFuel.isPending || !num(liters) || !num(amount)} />
        </View>
      </Section>

      {logs.length > 0 && (
        <Section title={tl('Recent fill-ups')}>
          {logs.map((f, i) => (
            <View key={f.id} className={`flex-row items-center gap-3 px-4 py-3 ${i === logs.length - 1 ? '' : 'border-b border-ink/10'}`}>
              <View className="flex-1">
                <Text className="font-jakarta-semibold text-[14px] text-ink">
                  {shortDate(f.filled_on)} · {peso(f.amount)}
                </Text>
                <Text className="font-jakarta text-[12px] text-muted">
                  {f.liters.toFixed(2)} L{f.odometer_km != null ? ` · ${km(f.odometer_km)}` : ''}
                </Text>
              </View>
              <Pressable onPress={() => removeFuel.mutate(f.id)} accessibilityRole="button" accessibilityLabel={tl('Remove the fill-up on {filled_on}', { filled_on: shortDate(f.filled_on) })} hitSlop={12}>
                <Ionicons name="trash-outline" size={18} className="text-muted" />
              </Pressable>
            </View>
          ))}
        </Section>
      )}
    </Page>
  );
}
