import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, driverApi, Text, type TextSize, type ThemeChoice, useSeasonStore, useSharedT, useTextSizeStore, useTheme } from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Text as PlainText, Pressable, Switch, View } from 'react-native';

import { Page, Section } from '../../components/account/RiderUI';
import { LANGUAGES, setLocale, type StringKey, useLocale, useT } from '../../i18n';

const SIZES: { id: TextSize; label: StringKey; sample: number }[] = [
  { id: 'NORMAL', label: 'display.size.normal', sample: 15 },
  { id: 'LARGE', label: 'display.size.large', sample: 17 },
  { id: 'XLARGE', label: 'display.size.xlarge', sample: 20 },
];

const THEMES: { id: ThemeChoice; label: StringKey; sub?: StringKey }[] = [
  { id: 'system', label: 'display.theme.system', sub: 'display.theme.system.sub' },
  { id: 'light', label: 'display.theme.light' },
  { id: 'dark', label: 'display.theme.dark' },
];

type Prefs = Awaited<ReturnType<typeof driverApi.preferences>>;

/**
 * The app's language and text size, saved to the driver's account so they follow them to a new
 * phone. Phase 27 adds Bisaya (Cebuano), Ilokano and bigger text. Appearance (System, Light, Dark)
 * is kept on this phone only.
 */
export function LanguageScreen() {
  const t = useT();
  const locale = useLocale();
  const size = useTextSizeStore((s) => s.size);
  const { choice: theme, setChoice: setTheme, colors } = useTheme();
  const tr = useSharedT();
  const seasonal = useSeasonStore((s) => s.on);
  const setSeasonal = useSeasonStore((s) => s.setOn);
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const onSaved = (saved: Prefs) => queryClient.setQueryData(['driver-preferences'], saved);

  const saveLocale = useMutation({
    mutationFn: driverApi.setLocale,
    onMutate: (l) => {
      setError(null);
      const before = locale;
      setLocale(l); // switch at once
      return { before };
    },
    onError: (e, _l, ctx) => {
      if (ctx) setLocale(ctx.before);
      setError(authErrorMessage(e));
    },
    onSuccess: onSaved,
  });

  const saveSize = useMutation({
    mutationFn: driverApi.setTextSize,
    onMutate: (s) => {
      setError(null);
      const before = size;
      useTextSizeStore.getState().setSize(s);
      return { before };
    },
    onError: (e, _s, ctx) => {
      if (ctx) useTextSizeStore.getState().setSize(ctx.before);
      setError(authErrorMessage(e));
    },
    onSuccess: onSaved,
  });

  return (
    <Page>
      <Section title={t('language.title')} footer={t('language.footer')}>
        {LANGUAGES.map((o, i) => {
          const on = o.id === locale;
          return (
            <Pressable
              key={o.id}
              onPress={() => !on && saveLocale.mutate(o.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              className={`min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5 ${i === LANGUAGES.length - 1 ? '' : 'border-b border-ink/10'}`}
            >
              <View className="flex-1">
                <Text className="font-jakarta-semibold text-[15px] text-ink">{o.label}</Text>
                <Text className="font-jakarta text-[13px] text-muted">{o.sub}</Text>
              </View>
              {on && <Ionicons name="checkmark-circle" size={22} className="text-amber-600 dark:text-brand-amber" />}
            </Pressable>
          );
        })}
      </Section>

      <Section title={t('display.textSize')} footer={t('display.textSize.footer')}>
        {SIZES.map((o, i) => {
          const on = o.id === size;
          return (
            <Pressable
              key={o.id}
              onPress={() => !on && saveSize.mutate(o.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              className={`min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5 ${i === SIZES.length - 1 ? '' : 'border-b border-ink/10'}`}
            >
              {/* Not scaled: each row shows how big text is at that setting. */}
              <PlainText className="flex-1 font-jakarta-semibold text-ink" style={{ fontSize: o.sample }}>
                {t(o.label)}
              </PlainText>
              {on && <Ionicons name="checkmark-circle" size={22} className="text-amber-600 dark:text-brand-amber" />}
            </Pressable>
          );
        })}
      </Section>
      <Section title={t('display.theme')} footer={t('display.theme.footer')}>
        {THEMES.map((o) => {
          const on = o.id === theme;
          return (
            <Pressable
              key={o.id}
              onPress={() => !on && void setTheme(o.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              className="min-h-[56px] flex-row items-center gap-3 border-b border-ink/10 px-4 py-3 active:bg-ink/5"
            >
              <View className="flex-1">
                <Text className="font-jakarta-semibold text-[15px] text-ink">{t(o.label)}</Text>
                {o.sub && <Text className="font-jakarta text-[13px] text-muted">{t(o.sub)}</Text>}
              </View>
              {on && <Ionicons name="checkmark-circle" size={22} className="text-amber-600 dark:text-brand-amber" />}
            </Pressable>
          );
        })}
        <View className="min-h-[56px] flex-row items-center gap-3 px-4 py-3">
          <View className="flex-1">
            <Text className="font-jakarta-semibold text-[15px] text-ink">{tr('season.title')}</Text>
            <Text className="font-jakarta text-[13px] text-muted">{tr('season.sub')}</Text>
          </View>
          <Switch
            value={seasonal}
            onValueChange={setSeasonal}
            trackColor={{ false: colors['line-strong'], true: '#10B981' }}
            thumbColor="#FFFFFF"
            accessibilityLabel={tr('season.title')}
          />
        </View>
      </Section>
      {error && <Text className="px-1 font-jakarta text-[13px] text-red-600 dark:text-red-300">{error}</Text>}
    </Page>
  );
}
