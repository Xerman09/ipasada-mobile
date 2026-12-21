import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, askForPush, type AssistanceNeed, type Me, type Preferences, Text, type TextSize, type ThemeChoice, useAuthStore, usePushStore, useSeasonStore, useSharedT, useTextSizeStore, useTheme } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Text as PlainText, Switch, View } from 'react-native';

import { AccountPage, Row, Section } from '../../components/account/AccountUI';
import { appVersionLabel } from '../../components/account/labels';
import { OfflineMapSection } from '../../components/account/OfflineMapSection';
import { type LightModeChoice, useLightMode, useLightModeStore } from '../../services/lightMode';
import { LANGUAGES, type StringKey, useLocaleStore, useT } from '../../i18n';

const THEMES: { id: ThemeChoice; label: StringKey; sub?: StringKey; icon: 'phone-portrait-outline' | 'sunny-outline' | 'moon-outline' }[] = [
  { id: 'system', label: 'display.theme.system', sub: 'display.theme.system.sub', icon: 'phone-portrait-outline' },
  { id: 'light', label: 'display.theme.light', icon: 'sunny-outline' },
  { id: 'dark', label: 'display.theme.dark', icon: 'moon-outline' },
];

const LIGHT: { id: LightModeChoice; label: StringKey; sub?: StringKey }[] = [
  { id: 'auto', label: 'light.auto', sub: 'light.auto.sub' },
  { id: 'on', label: 'light.on' },
  { id: 'off', label: 'light.off' },
];

const SIZES: { id: TextSize; label: StringKey; sample: number }[] = [
  { id: 'NORMAL', label: 'display.size.normal', sample: 15 },
  { id: 'LARGE', label: 'display.size.large', sample: 17 },
  { id: 'XLARGE', label: 'display.size.xlarge', sample: 20 },
];

export const ASSISTANCE: { id: AssistanceNeed; label: StringKey; icon: 'accessibility-outline' | 'walk-outline' | 'bag-handle-outline' }[] = [
  { id: 'WHEELCHAIR', label: 'help.wheelchair', icon: 'accessibility-outline' },
  { id: 'SENIOR', label: 'help.senior', icon: 'walk-outline' },
  { id: 'BAGGAGE', label: 'help.baggage', icon: 'bag-handle-outline' },
];

/**
 * Notifications, language, display (text size, simple mode) and the help usually needed on
 * rides, saved with PATCH /me/preferences; plus the app version.
 */
export function SettingsScreen() {
  const { colors, choice: theme, setChoice: setTheme } = useTheme();
  const router = useRouter();
  const t = useT();
  const queryClient = useQueryClient();
  const locale = useLocaleStore((s) => s.locale);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const prefs = me.data?.preferences;
  const [error, setError] = useState(false);
  const lightChoice = useLightModeStore((s) => s.choice);
  const setLight = useLightModeStore((s) => s.setChoice);
  const lightNow = useLightMode();
  const tr = useSharedT();
  const seasonal = useSeasonStore((s) => s.on);
  const setSeasonal = useSeasonStore((s) => s.setOn);
  const push = usePushStore((s) => s.allowed);
  const userId = useAuthStore((s) => s.user?.id);

  const save = useMutation({
    mutationFn: accountApi.updatePreferences,
    // Change the screen at once; put it back if the server refuses.
    onMutate: (change) => {
      setError(false);
      const before = queryClient.getQueryData<Me>(['me']);
      if (before?.preferences) queryClient.setQueryData<Me>(['me'], { ...before, preferences: { ...before.preferences, ...change } as Preferences });
      if (change.locale) useLocaleStore.getState().setLocale(change.locale);
      if (change.text_size) useTextSizeStore.getState().setSize(change.text_size);
      return { before };
    },
    onError: (_e, _change, ctx) => {
      setError(true);
      if (ctx?.before) {
        queryClient.setQueryData(['me'], ctx.before);
        useLocaleStore.getState().setLocale(ctx.before.preferences?.locale ?? 'en');
        useTextSizeStore.getState().setSize(ctx.before.preferences?.text_size ?? 'NORMAL');
      }
    },
    onSuccess: (saved) => {
      const current = queryClient.getQueryData<Me>(['me']);
      if (current) queryClient.setQueryData<Me>(['me'], { ...current, preferences: saved });
      // Promos off means ads only on the Ride tab.
      void queryClient.invalidateQueries({ queryKey: ['ad'] });
    },
  });

  return (
    <AccountPage>
      <Section title={t('settings.notifications')}>
        <Row
          icon="notifications-outline"
          title={t('settings.rideUpdates')}
          subtitle={t('settings.rideUpdates.sub')}
          right={
            // The phone decides: turning this on asks Android, turning it off opens its settings.
            <Switch
              value={push !== false}
              disabled={push === null || !userId}
              onValueChange={(on) => void (on && userId ? askForPush(userId) : Linking.openSettings())}
              trackColor={{ true: colors.primary, false: colors.line }}
              thumbColor="#FFFFFF"
              accessibilityLabel={t('settings.rideUpdates')}
            />
          }
        />
        <Row
          icon="megaphone-outline"
          title={t('settings.promos')}
          subtitle={t('settings.promos.sub')}
          right={
            <Switch
              value={prefs?.notify_promos ?? false}
              disabled={!prefs}
              onValueChange={(on) => save.mutate({ notify_promos: on })}
              trackColor={{ true: colors.primary, false: colors.line }}
              thumbColor="#FFFFFF"
              accessibilityLabel={t('settings.promos')}
            />
          }
          last
        />
      </Section>

      <Section title={t('settings.safety')} footer={t('settings.autoShare.footer')}>
        <Row
          icon="share-social-outline"
          title={t('settings.autoShare')}
          subtitle={t('settings.autoShare.sub')}
          right={
            <Switch
              value={prefs?.auto_share_trips ?? false}
              disabled={!prefs}
              onValueChange={(on) => save.mutate({ auto_share_trips: on })}
              trackColor={{ true: colors.primary, false: colors.line }}
              thumbColor="#FFFFFF"
              accessibilityLabel={t('settings.autoShare')}
            />
          }
          last
        />
      </Section>

      <Section title={t('settings.language')} footer={locale !== 'en' ? t('settings.language.note') : undefined}>
        {LANGUAGES.map((l, i) => (
          <Row
            key={l.id}
            icon={l.id === 'en' ? 'language-outline' : 'chatbubbles-outline'}
            title={l.label}
            subtitle={l.sub}
            onPress={l.id === locale ? undefined : () => save.mutate({ locale: l.id })}
            right={l.id === locale ? <Ionicons name="checkmark" size={20} className="text-primary" /> : null}
            last={i === LANGUAGES.length - 1}
          />
        ))}
      </Section>

      {/* Kept on this phone, not the account: it is about this screen, like the phone's own setting. */}
      <Section title={t('display.theme')} footer={t('display.theme.footer')}>
        {THEMES.map((o) => (
          <Row
            key={o.id}
            icon={o.icon}
            title={t(o.label)}
            subtitle={o.sub ? t(o.sub) : undefined}
            onPress={o.id === theme ? undefined : () => void setTheme(o.id)}
            right={o.id === theme ? <Ionicons name="checkmark" size={20} className="text-primary" /> : null}
          />
        ))}
        <Row
          icon="sparkles-outline"
          title={tr('season.title')}
          subtitle={tr('season.sub')}
          right={
            <Switch
              value={seasonal}
              onValueChange={setSeasonal}
              trackColor={{ true: colors.primary, false: colors.line }}
              thumbColor="#FFFFFF"
              accessibilityLabel={tr('season.title')}
            />
          }
          last
        />
      </Section>

      <Section title={t('display.textSize')} footer={t('display.textSize.footer')}>
        {SIZES.map((o, i) => (
          <Row
            key={o.id}
            icon="text-outline"
            title={t(o.label)}
            onPress={o.id === prefs?.text_size ? undefined : () => save.mutate({ text_size: o.id })}
            right={
              <View className="flex-row items-center gap-3">
                {/* Not scaled: shows how big text is at that setting. */}
                <PlainText className="font-jakarta-bold text-ink" style={{ fontSize: o.sample }}>
                  Aa
                </PlainText>
                <View style={{ width: 20 }}>{o.id === (prefs?.text_size ?? 'NORMAL') && <Ionicons name="checkmark" size={20} className="text-primary" />}</View>
              </View>
            }
            last={i === SIZES.length - 1}
          />
        ))}
      </Section>

      <Section title={t('display.simple')} footer={t('display.simple.footer')}>
        <Row
          icon="happy-outline"
          title={t('display.simple.title')}
          subtitle={t('display.simple.sub')}
          right={
            <Switch
              value={prefs?.simple_mode ?? false}
              disabled={!prefs}
              onValueChange={(on) => save.mutate({ simple_mode: on, ...(on && prefs?.text_size === 'NORMAL' ? { text_size: 'LARGE' as const } : {}) })}
              trackColor={{ true: colors.primary, false: colors.line }}
              thumbColor="#FFFFFF"
              accessibilityLabel={t('display.simple.title')}
            />
          }
          last
        />
      </Section>

      <Section title={t('help.title')} footer={t('help.footer')}>
        {ASSISTANCE.map((a, i) => {
          const needs = prefs?.assistance_needs ?? [];
          const on = needs.includes(a.id);
          return (
            <Row
              key={a.id}
              icon={a.icon}
              title={t(a.label)}
              right={
                <Switch
                  value={on}
                  disabled={!prefs}
                  onValueChange={(v) => save.mutate({ assistance_needs: v ? [...needs, a.id] : needs.filter((n) => n !== a.id) })}
                  trackColor={{ true: colors.primary, false: colors.line }}
                  thumbColor="#FFFFFF"
                  accessibilityLabel={t(a.label)}
                />
              }
              last={i === ASSISTANCE.length - 1}
            />
          );
        })}
      </Section>

      {error && <Text className="px-1 font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{t('settings.saveError')}</Text>}

      {/* Phase 40.3: kept on this phone, like the theme. */}
      <Section title={t('light.title')} footer={lightChoice === 'auto' && lightNow ? t('light.footer.onNow') : t('light.footer')}>
        {LIGHT.map((o, i) => (
          <Row
            key={o.id}
            icon={o.id === 'off' ? 'images-outline' : 'speedometer-outline'}
            title={t(o.label)}
            subtitle={o.sub ? t(o.sub) : undefined}
            onPress={o.id === lightChoice ? undefined : () => setLight(o.id)}
            right={o.id === lightChoice ? <Ionicons name="checkmark" size={20} className="text-primary" /> : null}
            last={i === LIGHT.length - 1}
          />
        ))}
      </Section>

      <OfflineMapSection />

      <Section title={t('settings.privacy')}>
        <Row icon="lock-closed-outline" title={t('account.privacy')} subtitle={t('settings.privacy.sub')} onPress={() => router.push('/me/privacy')} last />
      </Section>

      <Section title={t('settings.about')}>
        <Row icon="information-circle-outline" title={t('settings.version')} value={appVersionLabel()} last />
      </Section>
    </AccountPage>
  );
}
