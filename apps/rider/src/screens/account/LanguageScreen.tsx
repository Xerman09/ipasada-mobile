import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, driverApi } from '@itrike/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Page, Section } from '../../components/account/RiderUI';
import { type Locale, setLocale, useLocale, useT } from '../../i18n';

const OPTIONS: { id: Locale; label: string; sub: string }[] = [
  { id: 'en', label: 'English', sub: 'English' },
  { id: 'fil', label: 'Filipino', sub: 'Tagalog' },
];

/** English or Filipino, saved to the driver's account so it follows them to a new phone. */
export function LanguageScreen() {
  const t = useT();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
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
    onSuccess: (saved) => queryClient.setQueryData(['driver-preferences'], saved),
  });

  return (
    <Page>
      <Section title={t('language.title')} footer={t('language.footer')}>
        {OPTIONS.map((o, i) => {
          const on = o.id === locale;
          return (
            <Pressable
              key={o.id}
              onPress={() => !on && save.mutate(o.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              className={`min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:bg-white/5 ${i === OPTIONS.length - 1 ? '' : 'border-b border-white/10'}`}
            >
              <View className="flex-1">
                <Text className="font-jakarta-semibold text-[15px] text-white">{o.label}</Text>
                <Text className="font-jakarta text-[13px] text-slate-400">{o.sub}</Text>
              </View>
              {on && <Ionicons name="checkmark-circle" size={22} color="#F59E0B" />}
            </Pressable>
          );
        })}
      </Section>
      {error && <Text className="px-1 font-jakarta text-[13px] text-red-300">{error}</Text>}
    </Page>
  );
}
