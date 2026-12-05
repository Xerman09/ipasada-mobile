import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Text';

import { getConfig } from '../config';
import { LoginScreen } from '../ui/LoginScreen';
import { useSignupStore } from './signupStore';

/** Password sign-in, with sign-in by texted code and sign-up underneath. */
export function SignInScreen() {
  const router = useRouter();
  const start = useSignupStore((s) => s.start);
  const rider = getConfig().app === 'rider';

  const open = (mode: 'signin' | 'signup') => {
    start(mode);
    router.push('/otp');
  };

  return (
    <LoginScreen
      badge={rider ? 'Rider' : undefined}
      tone={rider ? 'dark' : 'light'}
      title="Welcome back"
      subtitle={rider ? 'Sign in to start your shift.' : 'Sign in to book your ride.'}
      footer={
        <View className="items-center gap-4">
          <Pressable onPress={() => open('signin')} accessibilityRole="button" hitSlop={8}>
            <Text className={`font-jakarta-semibold text-[15px] ${rider ? 'text-white' : 'text-ink'}`}>Sign in with a texted code</Text>
          </Pressable>
          <Pressable onPress={() => open('signup')} accessibilityRole="link" hitSlop={8} className="flex-row">
            <Text className={`font-jakarta text-[15px] ${rider ? 'text-slate-400' : 'text-muted'}`}>{rider ? 'New driver? ' : 'New to iPasada? '}</Text>
            <Text className={`font-jakarta-bold text-[15px] ${rider ? 'text-brand-amber' : 'text-amber-700 dark:text-amber-300'}`}>
              {rider ? 'Apply to drive' : 'Create an account'}
            </Text>
          </Pressable>
        </View>
      }
    />
  );
}
