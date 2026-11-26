import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getConfig } from '../config';
import { LoginScreen } from '../ui/LoginScreen';
import { TextLink, useAuthTone } from './AuthScaffold';
import { useSignupStore } from './signupStore';

/** Password sign-in, with links to sign in by code or create an account. */
export function SignInScreen() {
  const router = useRouter();
  const t = useAuthTone();
  const start = useSignupStore((s) => s.start);
  const rider = getConfig().app === 'rider';

  const open = (mode: 'signin' | 'signup') => {
    start(mode);
    router.push('/otp');
  };

  return (
    <SafeAreaView className={`flex-1 ${t.screen}`}>
      <LoginScreen
        appName={rider ? 'iTrike Rider' : 'iTrike'}
        tagline={rider ? 'Sign in to start your shift' : 'Sign in to book a tricycle from your TODA'}
        tone={rider ? 'dark' : 'light'}
        footer={
          <>
            <TextLink label="Sign in with a texted code instead" onPress={() => open('signin')} />
            <TextLink label={rider ? 'New driver? Create an account' : 'New to iTrike? Create an account'} onPress={() => open('signup')} />
          </>
        }
      />
    </SafeAreaView>
  );
}
