import { useHelpFaqs } from '@itrike/shared';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AccountPage, Row, Section } from '../../components/account/AccountUI';
import { useTourStore } from '../../tour/tourStore';

/** Answers describe how the app works today; keep them in step with the ride flow. */
/** Shown until the portal's Help center questions load, and when offline. */
const FAQ: { q: string; a: string }[] = [
  {
    q: 'What is the boarding PIN?',
    a: 'Each ride has a 4-digit PIN. Tell it to your driver when you get on, so the ride starts with the right passenger. Don’t share it before the tricycle arrives.',
  },
  {
    q: 'What’s the difference between iRide and weRide?',
    a: 'iRide is a tricycle just for you. weRide is a shared ride with other passengers; from a terminal, it leaves when the tricycle fills up.',
  },
  {
    q: 'Why was I asked to verify or prepay?',
    a: 'Some cash rides need Tier 2 identity verification or GCash/Maya prepayment first, for example rides between 9 PM and 5 AM, or if you’re new to cash rides.',
  },
  {
    q: 'What happens when I press SOS?',
    a: 'iPasada records the alert with your location, and texts your emergency contacts a live link to your ride.',
  },
  {
    q: 'How do I save Home or Work?',
    a: 'On the Ride tab, drop a pin on the place, then tap “Save place” on the fare screen.',
  },
];

function Faq({ q, a, last }: { q: string; a: string; last?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      onPress={() => setOpen(!open)}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      className={`px-4 py-4 active:bg-slate-50 ${last ? '' : 'border-b border-slate-100'}`}
    >
      <View className="flex-row items-center gap-3">
        <Text className="flex-1 font-jakarta-semibold text-[15px] text-brand-navy">{q}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#94A3B8" />
      </View>
      {open && <Text className="mt-2 font-jakarta text-[14px] leading-[21px] text-slate-600">{a}</Text>}
    </Pressable>
  );
}

export function HelpScreen() {
  const faqs = useHelpFaqs('passenger', FAQ);
  const router = useRouter();
  return (
    <AccountPage>
      <Section>
        <Row
          icon="play-circle-outline"
          title="How to use iPasada"
          subtitle="A 1-minute tour of booking, your PIN and safety"
          onPress={() => {
            router.navigate('/');
            useTourStore.getState().start();
          }}
          last
        />
      </Section>

      <Section title="Common questions">
        {faqs.map((f, i) => (
          <Faq key={f.q} {...f} last={i === faqs.length - 1} />
        ))}
      </Section>

      <Section title="Still need help?" footer="For an emergency during a ride, use the SOS button on your ride screen.">
        <Row icon="shield-outline" title="Safety" subtitle="SOS and emergency contacts" onPress={() => router.navigate('/safety')} />
        <Row icon="flag-outline" title="Report a problem with a ride" subtitle="Lost item, fare, driver or route" onPress={() => router.push({ pathname: '/me/support/new', params: { category: 'RIDE_ISSUE' } })} />
        <Row icon="chatbubble-ellipses-outline" title="Contact support" subtitle="Anything else, including your account" onPress={() => router.push('/me/support/new')} />
        <Row icon="file-tray-outline" title="My requests" subtitle="See replies from iPasada support" onPress={() => router.push('/me/support')} last />
      </Section>
    </AccountPage>
  );
}
