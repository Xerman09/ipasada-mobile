import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, driverApi, useAuthStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Badge, ConfirmSheet, daysUntil, Page, peso, Row, Section } from '../components/account/RiderUI';

const STATUS: Record<string, { label: string; tone: 'emerald' | 'amber' | 'crimson' | 'neutral' }> = {
  APPROVED: { label: 'Approved', tone: 'emerald' },
  SUSPENDED: { label: 'Suspended', tone: 'crimson' },
  EXPIRED: { label: 'Documents expired', tone: 'crimson' },
  DRAFT: { label: 'Application not sent', tone: 'neutral' },
  SUBMITTED: { label: 'Waiting for your TODA', tone: 'amber' },
  ENDORSED_BY_TODA: { label: 'Waiting for iPasada', tone: 'amber' },
  REJECTED: { label: 'Sent back for changes', tone: 'crimson' },
};

/** Warn this many days before the license or MTOP expires. */
const WARN_DAYS = 30;

function appVersion() {
  const name = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '—';
  return Application.nativeBuildVersion ? `${name} (${Application.nativeBuildVersion})` : name;
}

/**
 * The rider app's Account tab: who you are and your standing, reminders before your license or
 * MTOP expires, then your ratings, earnings, documents, help and sign-out.
 */
export function AccountScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const signOut = useAuthStore((s) => s.signOut);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const ratings = useQuery({ queryKey: ['driver-ratings'], queryFn: driverApi.ratings });
  const week = useQuery({ queryKey: ['driver-earnings', 7], queryFn: () => driverApi.earnings(7) });
  const contacts = useQuery({ queryKey: ['emergency-contacts'], queryFn: accountApi.emergencyContacts });
  const conduct = useQuery({ queryKey: ['conduct'], queryFn: driverApi.conduct });
  const [confirmOut, setConfirmOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const go = (href: Href) => () => router.push(href);

  const profile = me.data?.driver_profile;
  const toda = me.data?.toda_membership;
  const vehicle = me.data?.active_vehicle;
  const status = profile ? (STATUS[profile.verification_status] ?? { label: profile.verification_status, tone: 'neutral' as const }) : null;
  const name = me.data?.full_name ?? user.full_name ?? 'Driver';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';

  const expiring = [
    { what: 'Driver’s license', days: daysUntil(profile?.license_expiration_date) },
    { what: 'MTOP franchise', days: daysUntil(vehicle?.mtop_expiration_date) },
  ].filter((e): e is { what: string; days: number } => e.days !== null && e.days <= WARN_DAYS);

  return (
    <Page>
      <Pressable onPress={go('/me/documents')} accessibilityRole="button" className="flex-row items-center gap-4 px-1 active:opacity-80">
        <View className="items-center justify-center rounded-full bg-brand-amber" style={{ width: 64, height: 64 }}>
          <Text className="font-jakarta-extrabold text-[23px] text-brand-navy">{initials}</Text>
        </View>
        <View className="flex-1 gap-1">
          <Text className="font-jakarta-extrabold text-[21px] tracking-[-0.3px] text-white" numberOfLines={1}>
            {name}
          </Text>
          <Text className="font-jakarta text-[14px] text-slate-400">
            {user.phone_number}
            {profile?.driver_code ? ` · ${profile.driver_code}` : ''}
          </Text>
          <View className="mt-1 flex-row flex-wrap gap-1.5">
            {status && <Badge label={status.label} tone={status.tone} icon={status.tone === 'emerald' ? 'shield-checkmark' : undefined} />}
            {ratings.data?.average != null && <Badge label={`${ratings.data.average.toFixed(2)} ★`} tone="amber" />}
          </View>
        </View>
      </Pressable>

      {expiring.map((e) => (
        <Pressable key={e.what} onPress={go('/me/documents')} accessibilityRole="button" className="flex-row items-start gap-3 rounded-2xl p-4" style={{ backgroundColor: e.days < 0 ? 'rgba(220,38,38,0.18)' : 'rgba(245,158,11,0.15)' }}>
          <Ionicons name="alert-circle" size={20} color={e.days < 0 ? '#FCA5A5' : '#FCD34D'} />
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[15px] text-white">
              {e.days < 0 ? `Your ${e.what.toLowerCase()} has expired` : `Your ${e.what.toLowerCase()} expires in ${e.days} day${e.days === 1 ? '' : 's'}`}
            </Text>
            <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-slate-300">
              {e.days < 0 ? 'Your account is on hold until it’s renewed. Renew it, then send a photo from Documents.' : 'Renew it early so you can keep driving without a break.'}
            </Text>
          </View>
        </Pressable>
      ))}

      <Section title="Driving">
        <Row
          icon="star-outline"
          title="My ratings"
          subtitle={ratings.data ? (ratings.data.total ? `${ratings.data.total} rating${ratings.data.total === 1 ? '' : 's'} from passengers` : 'No ratings yet') : null}
          onPress={go('/me/ratings')}
        />
        <Row icon="stats-chart-outline" title="Earnings" subtitle={week.data ? `This week: ${peso(week.data.totals.kept)} kept from ${week.data.totals.passengers} passengers` : null} onPress={go('/me/earnings')} />
        <Row
          icon="shield-outline"
          title="Conduct notices"
          subtitle={conduct.data ? (conduct.data.active_suspension ? 'You are suspended. Tap to see why.' : conduct.data.notices.length ? `${conduct.data.notices.length} on your record` : 'No warnings. Keep it up!') : null}
          right={conduct.data?.unread ? <Badge label={`${conduct.data.unread} new`} tone="crimson" /> : null}
          onPress={go('/me/conduct')}
        />
        <Row icon="document-text-outline" title="Documents and tricycle" subtitle={toda ? `${toda.toda_code ?? toda.toda_name} · body no. ${toda.body_number}` : null} onPress={go('/me/documents')} last />
      </Section>

      <Section title="Safety">
        <Row
          icon="people-outline"
          title="Emergency contacts"
          subtitle={contacts.data ? (contacts.data.length ? `${contacts.data.length} of 3 · texted if you slide SOS` : 'Add someone to text if you slide SOS') : null}
          onPress={go('/me/emergency-contacts')}
          last
        />
      </Section>

      <Section title="Support">
        <Row icon="help-buoy-outline" title="Help center" subtitle="Wallet, queue, PIN, no-shows" onPress={go('/me/help')} />
        <Row icon="chatbubble-ellipses-outline" title="Contact support" onPress={go('/me/support/new')} />
        <Row icon="file-tray-outline" title="My requests" onPress={go('/me/support')} last />
      </Section>

      <Section title="Legal">
        <Row icon="document-outline" title="Terms of Service" onPress={go({ pathname: '/me/legal', params: { doc: 'terms' } })} />
        <Row icon="finger-print-outline" title="Privacy policy" onPress={go({ pathname: '/me/legal', params: { doc: 'privacy' } })} last />
      </Section>

      <Section>
        <Row icon="log-out-outline" title="Sign out" destructive onPress={() => setConfirmOut(true)} last />
      </Section>

      <Text className="text-center font-jakarta text-[12px] text-slate-500">iPasada Rider {appVersion()}</Text>

      <ConfirmSheet
        visible={confirmOut}
        title="Sign out of iPasada Rider?"
        body="Leave your terminal queue first if you’re in one. You’ll need to sign in again to take rides."
        confirmLabel="Sign out"
        busy={signingOut}
        onConfirm={async () => {
          setSigningOut(true);
          await signOut();
        }}
        onCancel={() => setConfirmOut(false)}
      />
    </Page>
  );
}
