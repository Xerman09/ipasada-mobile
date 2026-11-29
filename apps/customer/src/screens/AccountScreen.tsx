import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, placesApi, useAuthStore } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AccountPage, Avatar, Badge, ConfirmSheet, Row, Section } from '../components/account/AccountUI';
import { appVersionLabel, DISCOUNT_LABEL, isVerified, TIER_LABEL } from '../components/account/labels';

const MAX_CONTACTS = 3;

/**
 * The Account tab, laid out like Grab / Angkas / JoyRide: a profile header with the
 * verification tier, then grouped rows for the passenger's information, activity,
 * preferences and support, with Log out and Delete account at the end.
 */
export function AccountScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user)!;
  const signOut = useAuthStore((s) => s.signOut);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const places = useQuery({ queryKey: ['places'], queryFn: placesApi.list, staleTime: 60_000 });
  const contacts = useQuery({ queryKey: ['emergency-contacts'], queryFn: accountApi.emergencyContacts });
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const profile = me.data?.passenger_profile;
  const name = me.data?.full_name ?? user.full_name ?? 'Passenger';
  const verified = isVerified(profile?.kyc_tier);
  const go = (href: Href) => () => router.push(href);

  const saved = places.data?.saved ?? [];
  const hasHome = saved.some((p) => p.label === 'HOME');
  const hasWork = saved.some((p) => p.label === 'WORK');
  const placesSubtitle = places.isLoading
    ? null
    : [hasHome ? 'Home' : null, hasWork ? 'Work' : null].filter(Boolean).join(' · ') || 'Add Home and Work for one-tap booking';
  const otherCount = saved.filter((p) => p.label === 'OTHER').length;
  const contactCount = contacts.data?.length;

  const logOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  return (
    <AccountPage edges>
      {/* Profile header */}
      <Pressable onPress={go('/me/info')} accessibilityRole="button" accessibilityLabel="My information" className="flex-row items-center gap-4 px-1 active:opacity-80">
        <Avatar name={name} />
        <View className="flex-1 gap-1">
          <Text className="font-jakarta-extrabold text-[22px] tracking-[-0.4px] text-brand-navy" numberOfLines={1}>
            {name}
          </Text>
          <Text className="font-jakarta text-[14px] text-slate-500">{user.phone_number}</Text>
          <View className="mt-1 flex-row flex-wrap gap-1.5">
            {profile && (
              <Badge
                label={verified ? 'Verified' : `${TIER_LABEL[profile.kyc_tier] ?? profile.kyc_tier} account`}
                tone={verified ? 'emerald' : 'neutral'}
                icon={verified ? 'shield-checkmark' : 'person-outline'}
              />
            )}
            {profile && profile.discount_type !== 'NONE' && (
              <Badge label={`${DISCOUNT_LABEL[profile.discount_type] ?? profile.discount_type} fare`} tone="sky" icon="pricetag-outline" />
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
      </Pressable>

      {profile?.is_suspended && (
        <View className="flex-row items-start gap-3 rounded-2xl bg-red-50 p-4">
          <Ionicons name="alert-circle" size={20} color="#DC2626" />
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[15px] text-brand-crimson">Booking is paused</Text>
            <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-red-700">
              Your account can’t book rides right now. Contact iPasada support to have it reviewed.
            </Text>
          </View>
        </View>
      )}

      {profile && !verified && (
        <Pressable onPress={go('/verify-identity')} accessibilityRole="button" className="flex-row items-center gap-3 rounded-2xl bg-amber-50 p-4 active:opacity-80">
          <View className="size-10 items-center justify-center rounded-full bg-brand-amber/20">
            <Ionicons name="shield-checkmark-outline" size={20} color="#B45309" />
          </View>
          <View className="flex-1">
            <Text className="font-jakarta-bold text-[15px] text-brand-navy">Verify your identity</Text>
            <Text className="mt-0.5 font-jakarta text-[13px] leading-5 text-slate-600">A selfie and one valid ID. Some cash rides need it, like rides between 9 PM and 5 AM.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#B45309" />
        </Pressable>
      )}

      <Section title="Account">
        <Row icon="person-outline" title="My information" subtitle="Name, mobile number, ID verification" onPress={go('/me/info')} />
        <Row
          icon="bookmark-outline"
          title="Saved places"
          subtitle={otherCount > 0 && placesSubtitle ? `${placesSubtitle} · ${otherCount} more` : placesSubtitle}
          onPress={go('/me/places')}
        />
        <Row
          icon="people-outline"
          title="Emergency contacts"
          subtitle="Texted a live link to your ride if you press SOS"
          value={contactCount === undefined ? null : `${contactCount} of ${MAX_CONTACTS}`}
          onPress={go('/safety')}
        />
        <Row icon="wallet-outline" title="Payment methods" subtitle="Cash" onPress={go('/me/payments')} last />
      </Section>

      <Section title="Activity">
        <Row icon="time-outline" title="Ride history" subtitle="Past trips, fares and your ratings" onPress={go('/me/rides')} last />
      </Section>

      <Section title="Preferences">
        <Row icon="settings-outline" title="Settings" subtitle="Notifications, language, app version" onPress={go('/me/settings')} />
        <Row icon="lock-closed-outline" title="Privacy and data" subtitle="Your consent and how iPasada uses your data" onPress={go('/me/privacy')} last />
      </Section>

      <Section title="Support">
        <Row icon="help-buoy-outline" title="Help center" onPress={go('/me/help')} />
        <Row icon="shield-outline" title="Safety" subtitle="SOS and emergency contacts" onPress={go('/safety')} />
        <Row icon="document-text-outline" title="Terms of Service" onPress={go({ pathname: '/me/legal', params: { doc: 'terms' } })} />
        <Row icon="finger-print-outline" title="Privacy notice" onPress={go({ pathname: '/me/legal', params: { doc: 'privacy' } })} last />
      </Section>

      <Section>
        <Row icon="log-out-outline" title="Log out" destructive onPress={() => setConfirmLogout(true)} last />
      </Section>

      <View className="items-center gap-3">
        <Pressable onPress={go('/me/delete')} accessibilityRole="button" hitSlop={8}>
          <Text className="font-jakarta-semibold text-[14px] text-slate-500 underline">Delete account</Text>
        </Pressable>
        <Text className="font-jakarta text-[12px] text-slate-400">iPasada {appVersionLabel()}</Text>
      </View>

      <ConfirmSheet
        visible={confirmLogout}
        title="Log out of iPasada?"
        body="You’ll need to sign in again to book a ride."
        confirmLabel="Log out"
        destructive
        busy={signingOut}
        onConfirm={logOut}
        onCancel={() => setConfirmLogout(false)}
      />
    </AccountPage>
  );
}
