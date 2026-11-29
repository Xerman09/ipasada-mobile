import { authErrorMessage, ErrorBox, passengerApi, supportApi, type SupportCategory, type SupportTicket } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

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
                className={`rounded-full border px-3.5 py-2 ${on ? 'border-brand-amber bg-amber-50' : 'border-slate-200 bg-white'}`}
              >
                <Text className={`font-jakarta-semibold text-[14px] ${on ? 'text-amber-800' : 'text-brand-navy'}`}>{c.label}</Text>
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
            <Text className="p-4 font-jakarta text-[14px] text-slate-500">No rides yet.</Text>
          ) : (
            (rides.data?.data ?? []).slice(0, 5).map((r, i, list) => {
              const on = r.id === bookingId;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => setBookingId(on ? null : r.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  className={`flex-row items-center gap-3 px-4 py-3 active:bg-slate-50 ${i === list.length - 1 ? '' : 'border-b border-slate-100'}`}
                >
                  <View className="flex-1">
                    <Text className="font-jakarta-semibold text-[15px] text-brand-navy" numberOfLines={1}>
                      {r.dropoff.address ?? 'Pinned drop-off'}
                    </Text>
                    <Text className="font-jakarta text-[13px] text-slate-500">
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
            className="rounded-xl border border-slate-300 px-4 py-3 font-jakarta text-base text-brand-navy"
            style={{ minHeight: 140 }}
          />
        </View>
      </Section>

      {category === 'SAFETY' && (
        <Text className="px-1 font-jakarta text-[13px] leading-5 text-brand-crimson">If you are in danger now, use SOS on your ride screen or call 911.</Text>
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
      <View className="flex-1 items-center justify-center bg-brand-canvas">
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
            <View key={t.id} className="gap-2 rounded-2xl border border-slate-100 bg-white p-4">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="flex-1 font-jakarta-bold text-[15px] text-brand-navy">{LABEL[t.category] ?? t.category}</Text>
                <Badge label={STATUS[t.status].label} tone={STATUS[t.status].tone} />
              </View>
              <Text className="font-jakarta text-[13px] text-slate-500">Sent {shortDate(t.created_at)}</Text>
              <Text className="font-jakarta text-[14px] leading-5 text-slate-700" numberOfLines={4}>
                {t.message}
              </Text>
              {t.reply && (
                <View className="mt-1 gap-1 rounded-xl bg-amber-50 p-3">
                  <Text className="font-jakarta-bold text-[13px] text-amber-800">iPasada support{t.replied_at ? ` · ${shortDate(t.replied_at)}` : ''}</Text>
                  <Text className="font-jakarta text-[14px] leading-5 text-brand-navy">{t.reply}</Text>
                </View>
              )}
            </View>
          ))}
          <PillButton label="New request" variant="secondary" onPress={() => router.push('/me/support/new')} />
        </>
      )}
    </AccountPage>
  );
}
