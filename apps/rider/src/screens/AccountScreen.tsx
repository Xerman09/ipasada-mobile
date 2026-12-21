import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, driverApi, inboxApi, scheduledRideApi, payoutsApi, Text, useAuthStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Badge, ConfirmSheet, daysUntil, Page, peso, Row, Section } from '../components/account/RiderUI';
import { LANGUAGES, msg, useLocale, useT, useTl } from '../i18n';

const STATUS: Record<string, { label: string; tone: 'emerald' | 'amber' | 'crimson' | 'neutral' }> = {
  APPROVED: { label: msg('Approved'), tone: 'emerald' },
  SUSPENDED: { label: msg('Suspended'), tone: 'crimson' },
  EXPIRED: { label: msg('Documents expired'), tone: 'crimson' },
  DRAFT: { label: msg('Application not sent'), tone: 'neutral' },
  SUBMITTED: { label: msg('Waiting for your TODA'), tone: 'amber' },
  ENDORSED_BY_TODA: { label: msg('Waiting for iPasada'), tone: 'amber' },
  REJECTED: { label: msg('Sent back for changes'), tone: 'crimson' },
};

/** Warn this many days before the license or MTOP expires. */
const WARN_DAYS = 30;

function appVersion() {
  const name = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '—';
  return Application.nativeBuildVersion ? `${name} (${Application.nativeBuildVersion})` : name;
}

/**
 * The rider app's Account tab: who you are and your standing, reminders before your license or
 * MTOP expires, then driving, money (wallet, notifications, lost and found), safety, help and
 * sign-out. In English or Filipino (Account → Language).
 */
export function AccountScreen() {
  const tl = useTl();
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const user = useAuthStore((s) => s.user)!;
  const signOut = useAuthStore((s) => s.signOut);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const ratings = useQuery({ queryKey: ['driver-ratings'], queryFn: driverApi.ratings });
  const week = useQuery({ queryKey: ['driver-earnings', 7], queryFn: () => driverApi.earnings(7) });
  const contacts = useQuery({ queryKey: ['emergency-contacts'], queryFn: accountApi.emergencyContacts });
  const conduct = useQuery({ queryKey: ['conduct'], queryFn: driverApi.conduct });
  const wallet = useQuery({ queryKey: ['wallet'], queryFn: driverApi.wallet });
  const payouts = useQuery({ queryKey: ['payouts'], queryFn: payoutsApi.get, staleTime: 60_000 });
  const toConfirm = payouts.data?.payouts.filter((p) => p.status === 'PAID').length ?? 0;
  const inbox = useQuery({ queryKey: ['inbox'], queryFn: inboxApi.list, staleTime: 60_000 });
  const booked = useQuery({ queryKey: ['driver-scheduled-rides'], queryFn: scheduledRideApi.forDriver, staleTime: 60_000 });
  const openBooked = (booked.data ?? []).filter((r) => !r.mine).length;
  const myBooked = (booked.data ?? []).filter((r) => r.mine).length;
  const [confirmOut, setConfirmOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const go = (href: Href) => () => router.push(href);

  const profile = me.data?.driver_profile;
  const toda = me.data?.toda_membership;
  const vehicle = me.data?.active_vehicle;
  const status = profile ? (STATUS[profile.verification_status] ?? { label: profile.verification_status, tone: 'neutral' as const }) : null;
  const name = me.data?.full_name ?? user.full_name ?? 'Driver';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
  const unread = inbox.data?.unread ?? 0;

  const expiring = [
    { what: t('paper.license'), days: daysUntil(profile?.license_expiration_date) },
    { what: t('paper.mtop'), days: daysUntil(vehicle?.mtop_expiration_date) },
  ].filter((e): e is { what: string; days: number } => e.days !== null && e.days <= WARN_DAYS);

  const ratingsSub = ratings.data
    ? ratings.data.total === 0
      ? t('account.ratings.none')
      : ratings.data.total === 1
        ? t('account.ratings.one')
        : t('account.ratings.count', { n: ratings.data.total })
    : null;
  const conductSub = conduct.data
    ? conduct.data.active_suspension
      ? t('account.conduct.suspended')
      : conduct.data.reviews_waiting
        ? t('account.conduct.review')
        : conduct.data.notices.length
        ? t('account.conduct.count', { n: conduct.data.notices.length })
        : t('account.conduct.none')
    : null;

  return (
    <Page>
      <Pressable onPress={go('/me/documents')} accessibilityRole="button" className="flex-row items-center gap-4 px-1 active:opacity-80">
        <View className="items-center justify-center rounded-full bg-brand-amber" style={{ width: 64, height: 64 }}>
          <Text className="font-jakarta-extrabold text-[23px] text-brand-navy">{initials}</Text>
        </View>
        <View className="flex-1 gap-1">
          <Text className="font-jakarta-extrabold text-[21px] tracking-[-0.3px] text-ink" numberOfLines={1}>
            {name}
          </Text>
          <Text className="font-jakarta text-[14px] text-muted">
            {user.phone_number}
            {profile?.driver_code ? ` · ${profile.driver_code}` : ''}
          </Text>
          <View className="mt-1 flex-row flex-wrap gap-1.5">
            {status && <Badge label={tl(status.label)} tone={status.tone} icon={status.tone === 'emerald' ? 'shield-checkmark' : undefined} />}
            {ratings.data?.average != null && <Badge label={`${ratings.data.average.toFixed(2)} ★`} tone="amber" />}
          </View>
        </View>
      </Pressable>

      {expiring.map((e) => (
        <Pressable key={e.what} onPress={go('/me/documents')} accessibilityRole="button" className="flex-row items-start gap-3 rounded-2xl p-4" style={{ backgroundColor: e.days < 0 ? 'rgba(220,38,38,0.18)' : 'rgba(245,158,11,0.15)' }}>
          <Ionicons name="alert-circle" size={20} className={e.days < 0 ? 'text-red-600 dark:text-red-300' : 'text-amber-600 dark:text-amber-300'} />
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[15px] text-ink">
              {e.days < 0 ? t('account.expired', { what: e.what }) : e.days === 1 ? t('account.expires.one', { what: e.what }) : t('account.expires', { what: e.what, n: e.days })}
            </Text>
            <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-ink-2">{e.days < 0 ? t('account.expired.body') : t('account.expires.body')}</Text>
          </View>
        </Pressable>
      ))}

      <Section title={t('account.section.driving')}>
        <Row
          icon="calendar-outline"
          title={t('account.booked')}
          subtitle={myBooked ? t('account.booked.mine', { n: myBooked }) : t('account.booked.sub')}
          right={openBooked > 0 ? <Badge label={t('account.booked.open', { n: openBooked })} tone="amber" /> : null}
          onPress={go('/me/booked-rides')}
        />
        <Row icon="star-outline" title={t('account.ratings')} subtitle={ratingsSub} onPress={go('/me/ratings')} />
        <Row
          icon="stats-chart-outline"
          title={t('account.earnings')}
          subtitle={week.data ? t('account.earnings.week', { kept: peso(week.data.totals.kept), n: week.data.totals.passengers }) : null}
          onPress={go('/me/earnings')}
        />
        <Row icon="trophy-outline" title={t('account.bonuses')} subtitle={t('account.bonuses.sub')} onPress={go('/me/bonuses')} />
        <Row
          icon="shield-outline"
          title={t('account.conduct')}
          subtitle={conductSub}
          right={conduct.data && conduct.data.unread + (conduct.data.reviews_waiting ?? 0) > 0 ? <Badge label={t('account.conduct.new', { n: conduct.data.unread + (conduct.data.reviews_waiting ?? 0) })} tone="crimson" /> : null}
          onPress={go('/me/conduct')}
        />
        <Row
          icon="document-text-outline"
          title={t('account.documents')}
          subtitle={toda ? t('account.documents.sub', { toda: toda.toda_code ?? toda.toda_name ?? '', body: toda.body_number ?? '' }) : null}
          onPress={go('/me/documents')}
        />
        <Row icon="construct-outline" title={t('account.care')} subtitle={t('account.care.sub')} onPress={go('/me/vehicle-care')} />
        <Row icon="remove-circle-outline" title={tl("Roads where you can't stop")} subtitle={tl('Closed to pickups and drop-offs in your town')} onPress={go('/me/no-stop-roads')} last />
      </Section>

      <Section title={t('account.section.money')}>
        <Row icon="wallet-outline" title={t('account.wallet')} subtitle={wallet.data ? t('account.wallet.sub', { balance: peso(wallet.data.balance) }) : null} onPress={go('/me/wallet')} />
        {payouts.data && (payouts.data.enabled || payouts.data.payouts.length > 0) && (
          <Row
            icon="cash-outline"
            title={tl('Weekly payout')}
            subtitle={tl('Fares paid in the app, given to you in cash')}
            right={toConfirm > 0 ? <Badge label={tl('Confirm it')} tone="amber" /> : null}
            onPress={go('/me/payouts')}
          />
        )}
        <Row
          icon="notifications-outline"
          title={t('account.notifications')}
          subtitle={t('account.notifications.sub')}
          right={unread > 0 ? <Badge label={t('account.notifications.new', { n: unread })} tone="amber" /> : null}
          onPress={go('/me/notifications')}
        />
        <Row icon="briefcase-outline" title={t('account.lost')} subtitle={t('account.lost.sub')} onPress={go('/me/lost-items')} last />
      </Section>

      <Section title={t('account.section.safety')}>
        <Row
          icon="people-outline"
          title={t('account.contacts')}
          subtitle={contacts.data ? (contacts.data.length ? t('account.contacts.count', { n: contacts.data.length }) : t('account.contacts.none')) : null}
          onPress={go('/me/emergency-contacts')}
          last
        />
      </Section>

      <Section title={t('account.section.support')}>
        <Row icon="help-buoy-outline" title={t('account.help')} subtitle={t('account.help.sub')} onPress={go('/me/help')} />
        <Row icon="chatbubble-ellipses-outline" title={t('account.contact')} onPress={go('/me/support/new')} />
        <Row icon="file-tray-outline" title={t('account.requests')} onPress={go('/me/support')} last />
      </Section>

      <Section title={t('account.section.app')}>
        <Row icon="language-outline" title={t('account.language')} value={LANGUAGES.find((l) => l.id === locale)?.label} onPress={go('/me/language')} />
        <Row icon="document-outline" title={t('account.terms')} onPress={go({ pathname: '/me/legal', params: { doc: 'terms' } })} />
        <Row icon="finger-print-outline" title={t('account.privacy')} onPress={go({ pathname: '/me/legal', params: { doc: 'privacy' } })} last />
      </Section>

      <Section>
        <Row icon="log-out-outline" title={t('account.signout')} destructive onPress={() => setConfirmOut(true)} />
        <Row icon="trash-outline" title={tl('Delete account')} destructive onPress={go('/me/delete')} last />
      </Section>

      <Text className="text-center font-jakarta text-[12px] text-faint">{tl('iPasada Rider {appVersion}', { appVersion: appVersion() })}</Text>

      <ConfirmSheet
        visible={confirmOut}
        title={t('account.signout.title')}
        body={t('account.signout.body')}
        confirmLabel={t('account.signout')}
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
