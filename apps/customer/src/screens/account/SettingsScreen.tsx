import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Switch } from 'react-native';

import { AccountPage, ComingSoon, Row, Section } from '../../components/account/AccountUI';
import { appVersionLabel } from '../../components/account/labels';

/** Switches that show the current behaviour but can't be changed until the backend stores preferences. */
function LockedSwitch({ on }: { on: boolean }) {
  return <Switch value={on} disabled trackColor={{ true: '#FCD34D', false: '#E2E8F0' }} thumbColor="#FFFFFF" />;
}

export function SettingsScreen() {
  const router = useRouter();
  return (
    <AccountPage>
      <Section title="Notifications" footer="Ride updates are always on, so you know when your driver arrives. Choosing what else to get is coming soon.">
        <Row icon="notifications-outline" title="Ride updates" subtitle="Driver found, arriving, trip finished" right={<LockedSwitch on />} />
        <Row icon="megaphone-outline" title="Promos and news" right={<ComingSoon />} last />
      </Section>

      <Section title="Language">
        <Row icon="language-outline" title="English" right={<Ionicons name="checkmark" size={20} color="#B45309" />} />
        <Row icon="chatbubbles-outline" title="Filipino" disabled right={<ComingSoon />} last />
      </Section>

      <Section title="Privacy">
        <Row icon="lock-closed-outline" title="Privacy and data" subtitle="Your consent, and requests about your data" onPress={() => router.push('/me/privacy')} last />
      </Section>

      <Section title="About">
        <Row icon="information-circle-outline" title="App version" value={appVersionLabel()} last />
      </Section>
    </AccountPage>
  );
}
