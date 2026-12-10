import { Pressable, View } from 'react-native';

import type { AppLocale } from '../api';
import { useSharedLocaleStore, useSharedT } from '../i18n';
import { useAccent } from '../theme/accent';
import { Text } from '../ui/Text';

/** Each language named in itself, so a person can find theirs before they can read the rest. */
const OPTIONS: { id: AppLocale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'fil', label: 'Filipino' },
  { id: 'ceb', label: 'Bisaya' },
  { id: 'ilo', label: 'Ilokano' },
];

/**
 * Phase 34: language chips on the sign-in screen. The choice is remembered on the phone and saved
 * to the account once signed in, so a new user never has to find Settings in English first.
 */
export function LanguagePicker() {
  const locale = useSharedLocaleStore((s) => s.locale);
  const setLocale = useSharedLocaleStore((s) => s.setLocale);
  const tr = useSharedT();
  const accent = useAccent();

  return (
    <View className="flex-row flex-wrap items-center justify-center gap-2" accessibilityRole="radiogroup" accessibilityLabel={tr('auth.language')}>
      {OPTIONS.map((o) => {
        const on = o.id === locale;
        return (
          <Pressable
            key={o.id}
            onPress={() => setLocale(o.id, { pickedSignedOut: true })}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            hitSlop={6}
            className={`rounded-full border px-3 py-1.5 ${on ? accent.picked : 'border-line bg-surface'}`}
          >
            <Text className={`font-jakarta-semibold text-[13px] ${on ? accent.pickedText : 'text-muted'}`}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
