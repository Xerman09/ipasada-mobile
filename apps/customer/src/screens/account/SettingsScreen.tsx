import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, type Me, type Preferences } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Switch, Text } from 'react-native';

import { AccountPage, Row, Section } from '../../components/account/AccountUI';
import { appVersionLabel } from '../../components/account/labels';
import { type Locale, useLocaleStore, useT } from '../../i18n';

const LANGUAGES: { id: Locale; label: string; icon: 'language-outline' | 'chatbubbles-outline' }[] = [
  { id: 'en', label: 'English', icon: 'language-outline' },
  { id: 'fil', label: 'Filipino', icon: 'chatbubbles-outline' },
];

/** Notifications and language, saved with PATCH /me/preferences; plus the app version. */
export function SettingsScreen() {
  const router = useRouter();
  const t = useT();
  const queryClient = useQueryClient();
  const locale = useLocaleStore((s) => s.locale);
  const me = useQuery({ queryKey: ['me'], queryFn: accountApi.me });
  const prefs = me.data?.preferences;
  const [error, setError] = useState(false);

  const save = useMutation({
    mutationFn: accountApi.updatePreferences,
    // Change the screen at once; put it back if the server refuses.
    onMutate: (change) => {
      setError(false);
      const before = queryClient.getQueryData<Me>(['me']);
      if (before?.preferences) queryClient.setQueryData<Me>(['me'], { ...before, preferences: { ...before.preferences, ...change } as Preferences });
      if (change.locale) useLocaleStore.getState().setLocale(change.locale);
      return { before };
    },
    onError: (_e, _change, ctx) => {
      setError(true);
      if (ctx?.before) {
        queryClient.setQueryData(['me'], ctx.before);
        useLocaleStore.getState().setLocale(ctx.before.preferences?.locale ?? 'en');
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
          right={<Switch value disabled trackColor={{ true: '#FCD34D', false: '#E2E8F0' }} thumbColor="#FFFFFF" />}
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
              trackColor={{ true: '#F59E0B', false: '#E2E8F0' }}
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
              trackColor={{ true: '#F59E0B', false: '#E2E8F0' }}
              thumbColor="#FFFFFF"
              accessibilityLabel={t('settings.autoShare')}
            />
          }
          last
        />
      </Section>

      <Section title={t('settings.language')} footer={locale === 'fil' ? t('settings.language.note') : undefined}>
        {LANGUAGES.map((l, i) => (
          <Row
            key={l.id}
            icon={l.icon}
            title={l.label}
            onPress={l.id === locale ? undefined : () => save.mutate({ locale: l.id })}
            right={l.id === locale ? <Ionicons name="checkmark" size={20} color="#B45309" /> : null}
            last={i === LANGUAGES.length - 1}
          />
        ))}
      </Section>

      {error && <Text className="px-1 font-jakarta text-[13px] text-brand-crimson">{t('settings.saveError')}</Text>}

      <Section title={t('settings.privacy')}>
        <Row icon="lock-closed-outline" title={t('account.privacy')} subtitle={t('settings.privacy.sub')} onPress={() => router.push('/me/privacy')} last />
      </Section>

      <Section title={t('settings.about')}>
        <Row icon="information-circle-outline" title={t('settings.version')} value={appVersionLabel()} last />
      </Section>
    </AccountPage>
  );
}
