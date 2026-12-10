import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Text';
import { useSharedT } from '../i18n';
import { LanguagePicker } from './LanguagePicker';

import { getConfig } from '../config';
import { useAccent } from '../theme/accent';
import { LoginScreen } from '../ui/LoginScreen';
import { useSignupStore } from './signupStore';

/** Password sign-in, with sign-in by texted code and sign-up underneath. */
export function SignInScreen() {
  const router = useRouter();
  const start = useSignupStore((s) => s.start);
  const rider = getConfig().app === 'rider';
  const accent = useAccent();
  const tr = useSharedT();

  const open = (mode: 'signin' | 'signup') => {
    start(mode);
    router.push('/otp');
  };

  return (
    <LoginScreen
      badge={rider ? tr('auth.rider') : undefined}
      title={tr('auth.welcomeBack')}
      subtitle={rider ? tr('auth.subRider') : tr('auth.subPassenger')}
      footer={
        <View className="items-center gap-4">
          <Pressable onPress={() => open('signin')} accessibilityRole="button" hitSlop={8}>
            <Text className={`font-jakarta-semibold text-[15px] text-ink`}>{tr('auth.withCode')}</Text>
          </Pressable>
          <Pressable onPress={() => open('signup')} accessibilityRole="link" hitSlop={8} className="flex-row">
            <Text className={`font-jakarta text-[15px] text-muted`}>{rider ? tr('auth.newDriver') : tr('auth.newPassenger')}</Text>
            <Text className={`font-jakarta-bold text-[15px] ${accent.link}`}>
              {rider ? tr('auth.applyToDrive') : tr('auth.createAnAccount')}
            </Text>
          </Pressable>
          <LanguagePicker />
        </View>
      }
    />
  );
}
