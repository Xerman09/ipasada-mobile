import { authErrorMessage, driverApi, supportApi, type SupportCategory, type SupportTicket } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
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
        list.map((t) => (
          <View key={t.id} className="gap-2 rounded-2xl border border-ink/10 bg-surface p-4">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 font-jakarta-bold text-[15px] text-ink">{LABEL[t.category] ? tl(LABEL[t.category]) : t.category}</Text>
              <Badge label={tl(STATUS[t.status].label)} tone={STATUS[t.status].tone} />
            </View>
            <Text className="font-jakarta text-[13px] text-faint">{tl('Sent {created_at}', { created_at: shortDate(t.created_at) })}</Text>
            <Text className="font-jakarta text-[14px] leading-5 text-ink-2" numberOfLines={4}>
              {t.message}
            </Text>
            {t.reply && (
              <View className="mt-1 gap-1 rounded-xl p-3" style={{ backgroundColor: 'rgba(245,158,11,0.12)' }}>
                <Text className="font-jakarta-bold text-[13px] text-amber-700 dark:text-amber-300">{tl('iPasada support{replied_at}', { replied_at: t.replied_at ? ` · ${shortDate(t.replied_at)}` : '' })}</Text>
                <Text className="font-jakarta text-[14px] leading-5 text-ink">{t.reply}</Text>
              </View>
            )}
          </View>
        ))
      )}
      <Pill label={tl('New request')} variant="secondary" onPress={() => router.push('/me/support/new')} />
    </Page>
  );
}
