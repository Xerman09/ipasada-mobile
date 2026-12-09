import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Text';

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

  const open = (mode: 'signin' | 'signup') => {
    start(mode);
    router.push('/otp');
  };

  return (
    <LoginScreen
      badge={rider ? 'Rider' : undefined}
      title="Welcome back"
      subtitle={rider ? 'Sign in to start your shift.' : 'Sign in to book your ride.'}
      footer={
        <View className="items-center gap-4">
          <Pressable onPress={() => open('signin')} accessibilityRole="button" hitSlop={8}>
            <Text className={`font-jakarta-semibold text-[15px] text-ink`}>Sign in with a texted code</Text>
          </Pressable>
          <Pressable onPress={() => open('signup')} accessibilityRole="link" hitSlop={8} className="flex-row">
            <Text className={`font-jakarta text-[15px] text-muted`}>{rider ? 'New driver? ' : 'New to iPasada? '}</Text>
            <Text className={`font-jakarta-bold text-[15px] ${accent.link}`}>
              {rider ? 'Apply to drive' : 'Create an account'}
            </Text>
          </Pressable>
        </View>
      }
    />
  );
}
