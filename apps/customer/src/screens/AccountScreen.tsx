import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, inboxApi, pitakaApi, placesApi, rewardsApi, useAuthStore , Text } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AdCard } from '../ads/AdCard';
import { AccountPage, Avatar, Badge, ConfirmSheet, Row, Section } from '../components/account/AccountUI';
import { appVersionLabel, DISCOUNT_LABEL, isVerified } from '../components/account/labels';
import { useGameStore } from '../game/store';
import { msg, useT, useTl } from '../i18n';

const MAX_CONTACTS = 3;
const PAYMENT_LABEL = { CASH: msg('Cash'), GCASH: 'GCash', MAYA: 'Maya', PITAKA: 'Pitaka' } as const;

/**
 * The Account tab, laid out like Grab / Angkas / JoyRide: a profile header with the
 * verification tier, then grouped rows for the passenger's information, activity,
 * preferences and support, with Log out and Delete account at the end.
 */
export function AccountScreen() {
  const router = useRouter();
  const t = useT();
  const tl = useTl();
  const user = useAuthStore((s) => s.user)!;
  const signOut = useAuthStore((s) => s.signOut);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const places = useQuery({ queryKey: ['places'], queryFn: placesApi.list, staleTime: 60_000 });
  const contacts = useQuery({ queryKey: ['emergency-contacts'], queryFn: accountApi.emergencyContacts });
  const inbox = useQuery({ queryKey: ['inbox'], queryFn: inboxApi.list, staleTime: 60_000 });
  const rewards = useQuery({ queryKey: ['rewards'], queryFn: rewardsApi.get, staleTime: 60_000 });
  const game = useGameStore((s) => s.on);
  const best = useGameStore((s) => s.best);
  const pitaka = useQuery({ queryKey: ['pitaka'], queryFn: pitakaApi.get, staleTime: 60_000 });
  // Phase 45: also while Pitaka is off, when money is left in it.
  const showPitaka = pitaka.data ? pitaka.data.enabled || pitaka.data.balance > 0 : false;
  const unread = inbox.data?.unread ?? 0;
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const profile = me.data?.passenger_profile;
  const name = me.data?.full_name ?? user.full_name ?? 'Passenger';
  const verified = isVerified(profile?.kyc_tier);
  const go = (href: Href) => () => router.push(href);

  const saved = places.data?.saved ?? [];
  const hasHome = saved.some((p) => p.label === 'HOME');
  const hasWork = saved.some((p) => p.label === 'WORK');
  const otherCount = saved.filter((p) => p.label === 'OTHER').length;
  const placeNames = [hasHome ? 'Home' : null, hasWork ? 'Work' : null, otherCount > 0 ? t('account.places.more', { n: otherCount }) : null].filter(Boolean);
  const placesSubtitle = places.isLoading ? null : placeNames.join(' · ') || t('account.places.empty');
  const contactCount = contacts.data?.length;

  const logOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  return (
    <AccountPage edges>
      {/* Profile header */}
      <Pressable onPress={go('/me/info')} accessibilityRole="button" accessibilityLabel={t('account.info')} className="flex-row items-center gap-4 px-1 active:opacity-80">
        <Avatar name={name} />
        <View className="flex-1 gap-1">
          <Text className="font-jakarta-extrabold text-[22px] tracking-[-0.4px] text-ink" numberOfLines={1}>
            {name}
          </Text>
          <Text className="font-jakarta text-[14px] text-muted">{user.phone_number}</Text>
          <View className="mt-1 flex-row flex-wrap gap-1.5">
            {profile && (
              <Badge
                label={verified ? t('account.verified') : t('account.basic')}
                tone={verified ? 'emerald' : 'neutral'}
                icon={verified ? 'shield-checkmark' : 'person-outline'}
              />
            )}
            {profile && profile.discount_type !== 'NONE' && (
              <Badge label={t('account.fare', { discount: DISCOUNT_LABEL[profile.discount_type] ? tl(DISCOUNT_LABEL[profile.discount_type]) : profile.discount_type })} tone="sky" icon="pricetag-outline" />
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} className="text-line-strong dark:text-faint" />
      </Pressable>

      {profile?.is_suspended && (
        <View className="flex-row items-start gap-3 rounded-2xl bg-red-50 dark:bg-red-400/10 p-4">
          <Ionicons name="alert-circle" size={20} className="text-brand-crimson dark:text-red-400" />
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[15px] text-brand-crimson dark:text-red-400">{t('account.paused.title')}</Text>
            <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-red-700 dark:text-red-300">{t('account.paused.body')}</Text>
          </View>
        </View>
      )}

      {profile && !verified && (
        <Pressable onPress={go('/verify-identity')} accessibilityRole="button" className="flex-row items-center gap-3 rounded-2xl bg-gold-tint p-4 active:opacity-80">
          <View className="size-10 items-center justify-center rounded-full bg-gold/20">
            <Ionicons name="shield-checkmark-outline" size={20} className="text-gold-icon" />
          </View>
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[15px] text-ink">{t('account.verify.title')}</Text>
            <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-ink-3">{t('account.verify.body')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} className="text-gold-icon" />
        </Pressable>
      )}

      <Section title={t('account.section.account')}>
        <Row icon="person-outline" title={t('account.info')} subtitle={t('account.info.sub')} onPress={go('/me/info')} />
        <Row icon="bookmark-outline" title={t('account.places')} subtitle={placesSubtitle} onPress={go('/me/places')} />
        <Row
          icon="people-outline"
          title={t('account.contacts')}
          subtitle={t('account.contacts.sub')}
          value={contactCount === undefined ? null : t('account.contacts.count', { n: contactCount, max: MAX_CONTACTS })}
          onPress={go('/safety')}
        />
        <Row
          icon="pricetag-outline"
          title={t('account.discount')}
          subtitle={profile && profile.discount_id_verified && profile.discount_type !== 'NONE' ? t('account.fare', { discount: DISCOUNT_LABEL[profile.discount_type] ? tl(DISCOUNT_LABEL[profile.discount_type]) : profile.discount_type }) : t('account.discount.sub')}
          onPress={go('/me/discount')}
        />
        {showPitaka && <Row icon="wallet-outline" title="Pitaka" subtitle={tl('Balance ₱{balance}', { balance: pitaka.data!.available.toFixed(2) })} onPress={go('/me/pitaka')} />}
        <Row icon="card-outline" title={t('account.payments')} subtitle={tl(PAYMENT_LABEL[me.data?.preferences?.default_payment_method ?? 'CASH'])} onPress={go('/me/payments')} last />
      </Section>

      <Section title={t('account.section.activity')}>
        <Row
          icon="notifications-outline"
          title={t('account.notifications')}
          subtitle={t('account.notifications.sub')}
          right={unread > 0 ? <Badge label={t('account.notifications.new', { n: unread })} tone="amber" /> : undefined}
          onPress={go('/me/notifications')}
        />
        <Row icon="calendar-outline" title={t('account.booked')} subtitle={t('account.booked.sub')} onPress={go('/me/booked-rides')} />
        <Row icon="time-outline" title={t('account.rides')} subtitle={t('account.rides.sub')} onPress={go('/me/rides')} />
        <Row
          icon="gift-outline"
          title={t('account.rewards')}
          subtitle={rewards.data ? t('account.rewards.sub', { points: rewards.data.points.balance, n: rewards.data.vouchers.length }) : t('account.rewards.invite')}
          onPress={go('/me/rewards')}
          last={!game}
        />
        {game && <Row icon="game-controller-outline" title="Pasada Dash" subtitle={best > 0 ? tl('Your best: {count}', { count: best }) : tl('A quick game, just for fun')} onPress={go('/me/game')} last />}
      </Section>

      <Section title={t('account.section.preferences')}>
        <Row icon="settings-outline" title={t('account.settings')} subtitle={t('account.settings.sub')} onPress={go('/me/settings')} />
        <Row icon="lock-closed-outline" title={t('account.privacy')} subtitle={t('account.privacy.sub')} onPress={go('/me/privacy')} last />
      </Section>

      <Section title={t('account.section.support')}>
        <Row icon="help-buoy-outline" title={t('account.help')} onPress={go('/me/help')} />
        <Row icon="shield-outline" title={t('account.safety')} subtitle={t('account.safety.sub')} onPress={go('/safety')} />
        <Row icon="document-text-outline" title={t('account.terms')} onPress={go({ pathname: '/me/legal', params: { doc: 'terms' } })} />
        <Row icon="finger-print-outline" title={t('account.privacyNotice')} onPress={go({ pathname: '/me/legal', params: { doc: 'privacy' } })} last />
      </Section>

      <AdCard placement="ACCOUNT" />

      <Section>
        <Row icon="log-out-outline" title={t('account.logout')} destructive onPress={() => setConfirmLogout(true)} last />
      </Section>

      <View className="items-center gap-3">
        <Pressable onPress={go('/me/delete')} accessibilityRole="button" hitSlop={8}>
          <Text className="font-jakarta-semibold text-[14px] text-muted underline">{t('account.delete')}</Text>
        </Pressable>
        <Text className="font-jakarta text-[12px] text-muted">iPasada {appVersionLabel()}</Text>
      </View>

      <ConfirmSheet
        visible={confirmLogout}
        title={t('account.logout.title')}
        body={t('account.logout.body')}
        confirmLabel={t('account.logout')}
        cancelLabel={t('common.cancel')}
        destructive
        busy={signingOut}
        onConfirm={logOut}
        onCancel={() => setConfirmLogout(false)}
      />
    </AccountPage>
  );
}
