import { type LostItemReport, lostItemApi, useHelpFaqs } from '@itrike/shared';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

import { AccountPage, Badge, Row, Section } from '../../components/account/AccountUI';
import { TownHotlineRows } from '../../components/TownHotlineRows';
import { useTourStore } from '../../tour/tourStore';
import { msg, useTl } from '../../i18n';

/** Answers describe how the app works today; keep them in step with the ride flow. */
/** Shown until the portal's Help center questions load, and when offline. */
const FAQ: { q: string; a: string }[] = [
  {
    q: msg('What is the boarding PIN?'),
    a: msg('Each ride has a 4-digit PIN. Tell it to your driver when you get on, so the ride starts with the right passenger. Don’t share it before the tricycle arrives.'),
  },
  {
    q: msg('What’s the difference between iRide and weRide?'),
    a: msg('iRide is a tricycle just for you. weRide is a shared ride with other passengers; from a terminal, it leaves when the tricycle fills up.'),
  },
  {
    q: msg('Why was I asked to verify or prepay?'),
    a: msg('Some cash rides need Tier 2 identity verification or GCash/Maya prepayment first, for example rides between 9 PM and 5 AM, or if you’re new to cash rides.'),
  },
  {
    q: msg('What happens when I press SOS?'),
    a: msg('iPasada records the alert with your location, and texts your emergency contacts a live link to your ride.'),
  },
  {
    q: msg('How do I save Home or Work?'),
    a: msg('On the Ride tab, drop a pin on the place, then tap “Save place” on the fare screen.'),
  },
];

function Faq({ q, a, last }: { q: string; a: string; last?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      onPress={() => setOpen(!open)}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      className={`px-4 py-4 active:bg-surface-2 ${last ? '' : 'border-b border-line-soft'}`}
    >
      <View className="flex-row items-center gap-3">
        <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">{q}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} className="text-faint" />
      </View>
      {open && <Text className="mt-2 font-jakarta text-[14px] leading-[21px] text-ink-3">{a}</Text>}
    </Pressable>
  );
}

const LOST_STATUS: Record<LostItemReport['status'], { label: string; tone: 'amber' | 'emerald' | 'sky' | 'neutral' }> = {
  REPORTED: { label: msg('Looking for it'), tone: 'amber' },
  FOUND: { label: msg('Found'), tone: 'sky' },
  RETURNED: { label: msg('Returned'), tone: 'emerald' },
  NOT_FOUND: { label: msg('Not found'), tone: 'neutral' },
};

/** Lost item reports and where each stands; updated by the TODA or iPasada in the portal. */
function LostItems() {
  const tl = useTl();
  const items = useQuery({ queryKey: ['lost-items'], queryFn: lostItemApi.mine, staleTime: 60_000 });
  const list = items.data ?? [];
  if (list.length === 0) return null;
  return (
    <Section title={tl('My lost items')} footer={tl('We also send you a notification when the status changes.')}>
      {list.map((item, i) => {
        const status = LOST_STATUS[item.status];
        const day = item.ride?.date ?? item.reported_at;
        return (
          <View key={item.id} className={`gap-1.5 px-4 py-3.5 ${i === list.length - 1 ? '' : 'border-b border-line-soft'}`}>
            <View className="flex-row items-start gap-3">
              <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink" numberOfLines={2}>
                {item.description}
              </Text>
              <Badge label={tl(status.label)} tone={status.tone} />
            </View>
            <Text className="font-jakarta text-[12px] text-muted">
              {item.ride?.dropoff
                ? tl('Ride on {date} · to {dropoff}', { date: new Date(day).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }), dropoff: item.ride.dropoff })
                : tl('Ride on {date}', { date: new Date(day).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }) })}
            </Text>
            {item.note && <Text className="font-jakarta text-[14px] leading-5 text-ink-2">{item.note}</Text>}
          </View>
        );
      })}
    </Section>
  );
}

export function HelpScreen() {
  const tl = useTl();
  const faqs = useHelpFaqs('passenger', FAQ);
  const router = useRouter();
  return (
    <AccountPage>
      <Section>
        <Row
          icon="play-circle-outline"
          title={tl('How to use iPasada')}
          subtitle={tl('A 1-minute tour of booking, your PIN and safety')}
          onPress={() => {
            router.navigate('/');
            useTourStore.getState().start();
          }}
          last
        />
      </Section>

      <LostItems />

      <Section title={tl('Common questions')}>
        {faqs.map((f, i) => (
          <Faq key={f.q} {...f} last={i === faqs.length - 1} />
        ))}
      </Section>

      <Section title={tl('Still need help?')} footer={tl('For an emergency during a ride, use the SOS button on your ride screen.')}>
        <Row icon="shield-outline" title={tl('Safety')} subtitle={tl('SOS and emergency contacts')} onPress={() => router.navigate('/safety')} />
        <TownHotlineRows />
        <Row icon="flag-outline" title={tl('Report a problem with a ride')} subtitle={tl('Lost item, fare, driver or route')} onPress={() => router.push({ pathname: '/me/support/new', params: { category: 'RIDE_ISSUE' } })} />
        <Row icon="chatbubble-ellipses-outline" title={tl('Contact support')} subtitle={tl('Anything else, including your account')} onPress={() => router.push('/me/support/new')} />
        <Row icon="file-tray-outline" title={tl('My requests')} subtitle={tl('See replies from iPasada support')} onPress={() => router.push('/me/support')} last />
      </Section>
    </AccountPage>
  );
}
