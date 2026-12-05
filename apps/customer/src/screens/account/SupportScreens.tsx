import { authErrorMessage, ErrorBox, passengerApi, supportApi, type SupportCategory, type SupportTicket } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { Text } from '@itrike/shared';

import { AccountPage, Badge, EmptyState, type IconName, PillButton, Section } from '../../components/account/AccountUI';

export const CATEGORIES: { id: SupportCategory; label: string; icon: IconName }[] = [
  { id: 'RIDE_ISSUE', label: 'Problem with a ride', icon: 'car-outline' },
  { id: 'LOST_ITEM', label: 'Lost item', icon: 'briefcase-outline' },
  { id: 'PAYMENT', label: 'Fare or payment', icon: 'wallet-outline' },
  { id: 'SAFETY', label: 'Safety concern', icon: 'shield-outline' },
  { id: 'ACCOUNT', label: 'My account', icon: 'person-outline' },
  { id: 'OTHER', label: 'Something else', icon: 'chatbubble-ellipses-outline' },
];
const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label])) as Record<SupportCategory, string>;
const RIDE_TOPICS: SupportCategory[] = ['RIDE_ISSUE', 'LOST_ITEM', 'PAYMENT', 'SAFETY'];

const STATUS: Record<SupportTicket['status'], { label: string; tone: 'amber' | 'sky' | 'emerald' }> = {
  OPEN: { label: 'Waiting for reply', tone: 'amber' },
  IN_PROGRESS: { label: 'We’re on it', tone: 'sky' },
  RESOLVED: { label: 'Resolved', tone: 'emerald' },
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

/** /me/support/new?category=RIDE_ISSUE: POST /me/support-tickets, optionally about one recent ride. */
export function NewSupportRequestScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ category?: SupportCategory; booking?: string }>();
  const [category, setCategory] = useState<SupportCategory | null>(CATEGORIES.some((c) => c.id === params.category) ? params.category! : null);
  const [bookingId, setBookingId] = useState<string | null>(params.booking ?? null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const aboutRide = !!category && RIDE_TOPICS.includes(category);
  const rides = useQuery({ queryKey: ['ride-history-recent'], queryFn: () => passengerApi.history(1), enabled: aboutRide });

  const send = useMutation({
    mutationFn: () => supportApi.create({ category: category!, message: message.trim(), booking_id: aboutRide && bookingId ? bookingId : undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      router.replace('/me/support');
    },
    onError: (e) => setError(authErrorMessage(e)),
  });

  return (
    <AccountPage>
      <Section title="What is it about?">
        <View className="flex-row flex-wrap gap-2 p-4">
          {CATEGORIES.map((c) => {
            const on = c.id === category;
            return (
              <Pressable
                key={c.id}
                onPress={() => setCategory(c.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                className={`rounded-full border px-3.5 py-2 ${on ? 'border-brand-amber bg-amber-50 dark:bg-amber-400/10' : 'border-line bg-surface'}`}
              >
                <Text className={`font-jakarta-semibold text-[14px] ${on ? 'text-amber-800 dark:text-amber-300' : 'text-ink'}`}>{c.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Section>

      {aboutRide && (
        <Section title="Which ride? (optional)">
          {rides.isLoading ? (
            <View className="items-start p-4">
              <ActivityIndicator color="#F59E0B" />
            </View>
          ) : (rides.data?.data ?? []).length === 0 ? (
            <Text className="p-4 font-jakarta text-[14px] text-muted">No rides yet.</Text>
          ) : (
            (rides.data?.data ?? []).slice(0, 5).map((r, i, list) => {
              const on = r.id === bookingId;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => setBookingId(on ? null : r.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  className={`flex-row items-center gap-3 px-4 py-3 active:bg-surface-2 ${i === list.length - 1 ? '' : 'border-b border-line-soft'}`}
                >
                  <View className="flex-1">
                    <Text className="font-jakarta-semibold text-[15px] text-ink" numberOfLines={1}>
                      {r.dropoff.address ?? 'Pinned drop-off'}
                    </Text>
                    <Text className="font-jakarta text-[13px] text-muted">
                      {shortDate(r.created_at)} · ₱{r.fare}
                    </Text>
                  </View>
                  <View
                    className="items-center justify-center rounded-full border-2"
                    style={{ width: 22, height: 22, borderColor: on ? '#F59E0B' : '#CBD5E1', backgroundColor: on ? '#F59E0B' : 'transparent' }}
                  />
                </Pressable>
              );
            })
          )}
        </Section>
      )}

      <Section title="Tell us what happened">
        <View className="p-4">
          <TextInput
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={2000}
            placeholder="Include times, places and anything that helps us look into it."
            placeholderTextColor="#94A3B8"
            accessibilityLabel="Message"
            textAlignVertical="top"
            className="rounded-xl border border-line-strong px-4 py-3 font-jakarta text-base text-ink"
            style={{ minHeight: 140 }}
          />
        </View>
      </Section>

      {category === 'SAFETY' && (
        <Text className="px-1 font-jakarta text-[13px] leading-5 text-brand-crimson dark:text-red-400">If you are in danger now, use SOS on your ride screen or call 911.</Text>
      )}
      <ErrorBox message={error} />
      <PillButton
        label={send.isPending ? 'Sending…' : 'Send to support'}
        onPress={() => send.mutate()}
        disabled={!category || message.trim().length < 10 || send.isPending}
      />
    </AccountPage>
  );
}

/** /me/support: the passenger's requests and the replies from iPasada support. */
export function SupportRequestsScreen() {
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
    <AccountPage>
      {tickets.isError ? (
        <EmptyState icon="cloud-offline-outline" title="Couldn’t load your requests" body={authErrorMessage(tickets.error)} action={{ label: 'Try again', onPress: () => tickets.refetch() }} />
      ) : list.length === 0 ? (
        <EmptyState
          icon="chatbubbles-outline"
          title="No requests yet"
          body="Questions and problems you send to iPasada support show here, with our replies."
          action={{ label: 'Contact support', onPress: () => router.push('/me/support/new') }}
        />
      ) : (
        <>
          {list.map((t) => (
            <TicketCard key={t.id} ticket={t} />
          ))}
          <PillButton label="New request" variant="secondary" onPress={() => router.push('/me/support/new')} />
        </>
      )}
    </AccountPage>
  );
}

/** One request: who handles it and by when, each step so far, the reply, and the rating once resolved. */
function TicketCard({ ticket: t }: { ticket: SupportTicket }) {
  const [showSteps, setShowSteps] = useState(false);
  const status = STATUS[t.status];

  return (
    <View className="gap-2 rounded-2xl border border-line-soft bg-surface p-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="flex-1 font-jakarta-bold text-[15px] text-ink">{LABEL[t.category] ?? t.category}</Text>
        <Badge label={t.is_late ? 'Late' : status.label} tone={t.is_late ? 'amber' : status.tone} />
      </View>
      <Text className="font-jakarta text-[13px] text-muted">
        Sent {shortDate(t.created_at)} · {t.owner_label}
      </Text>
      {t.due_at && (
        <Text className={`font-jakarta-semibold text-[13px] ${t.is_late ? 'text-red-600 dark:text-red-300' : 'text-ink-3'}`}>
          {t.is_late ? `Running late. It was due ${dateTime(t.due_at)}; iPasada support is following up.` : `Reply expected by ${dateTime(t.due_at)}`}
        </Text>
      )}
      <Text className="font-jakarta text-[14px] leading-5 text-ink-2" numberOfLines={4}>
        {t.message}
      </Text>
      {t.reply && (
        <View className="mt-1 gap-1 rounded-xl bg-amber-50 dark:bg-amber-400/10 p-3">
          <Text className="font-jakarta-bold text-[13px] text-amber-800 dark:text-amber-300">
            Reply{t.replied_at ? ` · ${shortDate(t.replied_at)}` : ''}
          </Text>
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
          <Text className="font-jakarta-semibold text-[13px] text-ink">{showSteps ? 'Hide steps' : `See all steps (${t.steps.length})`}</Text>
          <Ionicons name={showSteps ? 'chevron-up' : 'chevron-down'} size={14} className="text-ink" />
        </Pressable>
      )}
      {showSteps && (
        <View className="gap-3 border-l-2 border-line pl-3">
          {t.steps.map((s, i) => (
            <View key={`${s.kind}-${i}`} className="gap-0.5">
              <Text className="font-jakarta-bold text-[13px] text-ink">{s.label}</Text>
              <Text className="font-jakarta text-[12px] text-muted">{dateTime(s.at)}</Text>
              {s.note ? <Text className="font-jakarta text-[13px] leading-5 text-ink-2">{s.note}</Text> : null}
            </View>
          ))}
        </View>
      )}

      {t.rating ? (
        <View className="flex-row items-center gap-1">
          <Text className="font-jakarta text-[13px] text-ink-3">You rated how this was handled</Text>
          <Stars value={t.rating} />
        </View>
      ) : t.can_rate ? (
        <RateTicket id={t.id} />
      ) : null}
    </View>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <View className="flex-row" accessibilityLabel={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons key={n} name={n <= value ? 'star' : 'star-outline'} size={14} color="#F59E0B" />
      ))}
    </View>
  );
}

/** POST /me/support-tickets/{id}/rating: 1 to 5 stars and an optional comment, once. */
function RateTicket({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const rate = useMutation({
    mutationFn: () => supportApi.rate(id, { rating, comment: comment.trim() || undefined }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['support-tickets'] }),
  });

  return (
    <View className="mt-1 gap-2 rounded-xl bg-surface-2 p-3">
      <Text className="font-jakarta-bold text-[13px] text-ink">How well was this handled?</Text>
      <View className="flex-row gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            onPress={() => setRating(n)}
            accessibilityRole="button"
            accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
            accessibilityState={{ selected: rating === n }}
            className="size-11 items-center justify-center"
          >
            <Ionicons name={n <= rating ? 'star' : 'star-outline'} size={26} color="#F59E0B" />
          </Pressable>
        ))}
      </View>
      {rating > 0 && (
        <>
          <TextInput
            value={comment}
            onChangeText={setComment}
            maxLength={500}
            placeholder="Anything to add? (optional)"
            placeholderTextColor="#94A3B8"
            accessibilityLabel="Comment about how it was handled"
            className="rounded-xl border border-line-strong bg-surface px-4 py-3 font-jakarta text-base text-ink"
          />
          {rate.isError && <ErrorBox message={authErrorMessage(rate.error)} />}
          <PillButton label={rate.isPending ? 'Sending…' : 'Send rating'} onPress={() => rate.mutate()} disabled={rate.isPending} />
        </>
      )}
    </View>
  );
}
