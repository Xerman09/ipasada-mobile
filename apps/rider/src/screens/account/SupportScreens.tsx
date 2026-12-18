import { authErrorMessage, driverApi, supportApi, type SupportCategory, type SupportTicket } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { Text } from '@itrike/shared';

import { Badge, Empty, Page, Pill, Section, shortDate } from '../../components/account/RiderUI';
import { msg, useTl } from '../../i18n';

const CATEGORIES: { id: SupportCategory; label: string }[] = [
  { id: 'RIDE_ISSUE', label: msg('Problem with a trip') },
  { id: 'LOST_ITEM', label: msg('Passenger left something') },
  { id: 'PAYMENT', label: msg('Wallet or commission') },
  { id: 'SAFETY', label: msg('Safety concern') },
  { id: 'ACCOUNT', label: msg('Account or papers') },
  { id: 'OTHER', label: msg('Something else') },
];
const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label])) as Record<SupportCategory, string>;
const TRIP_TOPICS: SupportCategory[] = ['RIDE_ISSUE', 'LOST_ITEM', 'PAYMENT', 'SAFETY'];

const STATUS: Record<SupportTicket['status'], { label: string; tone: 'amber' | 'neutral' | 'emerald' }> = {
  OPEN: { label: msg('Waiting for reply'), tone: 'amber' },
  IN_PROGRESS: { label: msg('We’re on it'), tone: 'neutral' },
  RESOLVED: { label: msg('Resolved'), tone: 'emerald' },
};

/** /me/support/new: POST /me/support-tickets, optionally about one passenger on a recent trip. */
export function NewSupportRequestScreen() {
  const tl = useTl();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ category?: SupportCategory }>();
  const [category, setCategory] = useState<SupportCategory | null>(CATEGORIES.some((c) => c.id === params.category) ? params.category! : null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const aboutTrip = !!category && TRIP_TOPICS.includes(category);
  const trips = useQuery({ queryKey: ['driver-trips', 1], queryFn: () => driverApi.trips(1), enabled: aboutTrip });
  // One row per passenger, newest trips first.
  const passengers = (trips.data?.data ?? []).flatMap((t) => t.bookings.map((b) => ({ ...b, at: t.completed_at ?? t.started_at }))).slice(0, 6);

  const send = useMutation({
    mutationFn: () => supportApi.create({ category: category!, message: message.trim(), booking_id: aboutTrip && bookingId ? bookingId : undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['driver-lost-items'] });
      router.replace('/me/support');
    },
    onError: (e) => setError(authErrorMessage(e)),
  });

  return (
    <Page>
      <Section title={tl('What is it about?')}>
        <View className="flex-row flex-wrap gap-2 p-4">
          {CATEGORIES.map((c) => {
            const on = c.id === category;
            return (
              <Pressable
                key={c.id}
                onPress={() => setCategory(c.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                className={`rounded-full border px-3.5 py-2 ${on ? 'border-brand-amber bg-brand-amber/15' : 'border-ink/15'}`}
              >
                <Text className={`font-jakarta-semibold text-[14px] ${on ? 'text-amber-800 dark:text-amber-300' : 'text-ink-2'}`}>
                  {tl(c.label)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Section>

      {aboutTrip && (
        <Section title={tl('Which passenger? (optional)')}>
          {trips.isLoading ? (
            <View className="items-start p-4">
              <ActivityIndicator color="#F59E0B" />
            </View>
          ) : passengers.length === 0 ? (
            <Text className="p-4 font-jakarta text-[14px] text-muted">{tl('No recent trips.')}</Text>
          ) : (
            passengers.map((p, i) => {
              const on = p.id === bookingId;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setBookingId(on ? null : p.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  className={`flex-row items-center gap-3 px-4 py-3 active:bg-ink/5 ${i === passengers.length - 1 ? '' : 'border-b border-ink/10'}`}
                >
                  <View className="flex-1">
                    <Text className="font-jakarta-semibold text-[15px] text-ink">{p.passenger.name}</Text>
                    <Text className="font-jakarta text-[13px] text-muted">
                      {p.at ? shortDate(p.at) : tl('Trip')} · ₱{p.fare}
                    </Text>
                  </View>
                  <View className={`rounded-full border-2 ${on ? 'border-brand-amber bg-brand-amber' : 'border-line-strong'}`} style={{ width: 22, height: 22 }} />
                </Pressable>
              );
            })
          )}
        </Section>
      )}

      <Section title={tl('Tell us what happened')}>
        <View className="p-4">
          <TextInput
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={2000}
            placeholder={tl('Include times, places and anything that helps us look into it.')}
            placeholderTextColor="#64748B"
            accessibilityLabel={tl('Message')}
            textAlignVertical="top"
            className="rounded-xl border border-ink/15 px-4 py-3 font-jakarta text-base text-ink"
            style={{ minHeight: 140 }}
          />
        </View>
      </Section>

      {category === 'SAFETY' && <Text className="px-1 font-jakarta text-[13px] leading-5 text-red-600 dark:text-red-300">{tl('If anyone is in danger now, call 911 first.')}</Text>}
      {error && <Text className="px-1 font-jakarta text-[14px] text-red-600 dark:text-red-300">{error}</Text>}
      <Pill label={send.isPending ? tl('Sending…') : tl('Send to support')} onPress={() => send.mutate()} disabled={!category || message.trim().length < 10 || send.isPending} />
    </Page>
  );
}

/** /me/support: the driver's requests and iPasada's replies. */
export function SupportRequestsScreen() {
  const tl = useTl();
  const router = useRouter();
  const tickets = useQuery({ queryKey: ['support-tickets'], queryFn: supportApi.list });

  if (tickets.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  const list = tickets.data ?? [];

  return (
    <Page>
      {tickets.isError ? (
        <Empty icon="cloud-offline-outline" title={tl('Couldn’t load your requests')} body={authErrorMessage(tickets.error)} />
      ) : list.length === 0 ? (
        <Empty icon="chatbubbles-outline" title={tl('No requests yet')} body={tl('Questions and problems you send to iPasada support show here, with our replies.')} />
      ) : (
        list.map((t) => <TicketCard key={t.id} ticket={t} />)
      )}
      <Pill label={tl('New request')} variant="secondary" onPress={() => router.push('/me/support/new')} />
    </Page>
  );
}

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });

/** Phase 37.1: one request, with who handles it, the deadline and every step, like the passenger app. */
function TicketCard({ ticket: t }: { ticket: SupportTicket }) {
  const tl = useTl();
  const [showSteps, setShowSteps] = useState(false);
  const status = STATUS[t.status];

  return (
    <View className="gap-2 rounded-2xl border border-ink/10 bg-surface p-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 font-jakarta-bold text-[15px] text-ink">{LABEL[t.category] ? tl(LABEL[t.category]) : t.category}</Text>
        <Badge label={t.is_late ? tl('Late') : tl(status.label)} tone={t.is_late ? 'amber' : status.tone} />
      </View>
      <Text className="font-jakarta text-[13px] text-faint">{tl('Sent {created_at} · {owner_label}', { created_at: shortDate(t.created_at), owner_label: t.owner_label })}</Text>
      {t.due_at && (
        <Text className={`font-jakarta-semibold text-[13px] ${t.is_late ? 'text-red-600 dark:text-red-300' : 'text-ink-3'}`}>
          {t.is_late ? tl('Running late. It was due {due_at}; iPasada support is following up.', { due_at: dateTime(t.due_at) }) : tl('Reply expected by {due_at}', { due_at: dateTime(t.due_at) })}
        </Text>
      )}
      <Text className="font-jakarta text-[14px] leading-5 text-ink-2" numberOfLines={4}>
        {t.message}
      </Text>
      {t.reply && (
        <View className="mt-1 gap-1 rounded-xl p-3" style={{ backgroundColor: 'rgba(245,158,11,0.12)' }}>
          <Text className="font-jakarta-bold text-[13px] text-amber-700 dark:text-amber-300">{tl('Reply{replied_at}', { replied_at: t.replied_at ? ` · ${shortDate(t.replied_at)}` : '' })}</Text>
          <Text className="font-jakarta text-[14px] leading-5 text-ink">{t.reply}</Text>
        </View>
      )}
      {t.steps.length > 0 && (
        <Pressable
          onPress={() => setShowSteps((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showSteps }}
          className="min-h-[44px] flex-row items-center gap-1"
        >
          <Text className="font-jakarta-semibold text-[13px] text-ink">{showSteps ? tl('Hide steps') : tl('See all steps ({steps})', { steps: t.steps.length })}</Text>
          <Ionicons name={showSteps ? 'chevron-up' : 'chevron-down'} size={14} className="text-ink" />
        </Pressable>
      )}
      {showSteps && (
        <View className="gap-3 border-l-2 border-ink/15 pl-3">
          {t.steps.map((s, i) => (
            <View key={`${s.kind}-${i}`} className="gap-0.5">
              <Text className="font-jakarta-bold text-[13px] text-ink">{s.label}</Text>
              <Text className="font-jakarta text-[12px] text-faint">{dateTime(s.at)}</Text>
              {s.note ? <Text className="font-jakarta text-[13px] leading-5 text-ink-2">{s.note}</Text> : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
