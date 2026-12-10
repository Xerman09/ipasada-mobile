import { useHelpFaqs , Text } from '@itrike/shared';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Page, Row, Section } from '../../components/account/RiderUI';
import { TownHotlineRows } from '../../components/TownHotlineRows';
import { msg, useTl } from '../../i18n';

/** Answers describe how the rider app works today; keep them in step with the queue and trip flow. */
/** Shown until the portal's Help center questions load, and when offline. */
const FAQ: { q: string; a: string }[] = [
  {
    q: msg('How do I join my terminal queue?'),
    a: msg('Turn on your shift on the Dashboard, go to your TODA terminal and pick it from the list. You’ll take a quick selfie first, and you need to be at the terminal.'),
  },
  {
    q: msg('Why is my wallet locked?'),
    a: msg('A commission is taken from your credit wallet after each trip. When the balance goes below ₱0.00 the wallet locks and you can’t join a queue. Cash in at your TODA office to unlock it.'),
  },
  {
    q: msg('What is the boarding PIN?'),
    a: msg('Each passenger has a 4-digit PIN. Ask for it when they board and enter it in the app. The ride only starts with the right PIN.'),
  },
  {
    q: msg('The passenger didn’t show up. What do I do?'),
    a: msg('Tap “I’ve arrived” when you reach the pickup. If the passenger still hasn’t come after the 5-minute wait, you can mark a no-show from the pickup point.'),
  },
  {
    q: msg('What should I do in an emergency?'),
    a: msg('During a trip, slide SOS on the trip screen. It alerts the iPasada command center with your location and texts your emergency contacts (add them under Account → Emergency contacts). If anyone is in danger, also call 911.'),
  },
];

function Faq({ q, a, last }: { q: string; a: string; last?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      onPress={() => setOpen(!open)}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      className={`px-4 py-4 active:bg-ink/5 ${last ? '' : 'border-b border-ink/10'}`}
    >
      <View className="flex-row items-center gap-3">
        <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">{q}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} className="text-muted dark:text-faint" />
      </View>
      {open && <Text className="mt-2 font-jakarta text-[14px] leading-[21px] text-ink-2">{a}</Text>}
    </Pressable>
  );
}

export function HelpScreen() {
  const tl = useTl();
  const faqs = useHelpFaqs('driver', FAQ);
  const router = useRouter();
  return (
    <Page>
      <Section title={tl('Common questions')}>
        {faqs.map((f, i) => (
          <Faq key={f.q} {...f} last={i === faqs.length - 1} />
        ))}
      </Section>
      <Section title={tl('Still need help?')}>
        <TownHotlineRows />
        <Row icon="flag-outline" title={tl('Report a problem with a trip')} subtitle={tl('A passenger, fare, route or lost item')} onPress={() => router.push({ pathname: '/me/support/new', params: { category: 'RIDE_ISSUE' } })} />
        <Row icon="chatbubble-ellipses-outline" title={tl('Contact support')} subtitle={tl('Wallet, account, papers or anything else')} onPress={() => router.push('/me/support/new')} />
        <Row icon="file-tray-outline" title={tl('My requests')} subtitle={tl('See replies from iPasada support')} onPress={() => router.push('/me/support')} last />
      </Section>
    </Page>
  );
}
