import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { getConfig } from '../config';
import { LoginScreen } from '../ui/LoginScreen';
import { useSignupStore } from './signupStore';

/** Password sign-in, with sign-in by texted code and sign-up underneath. */
export function SignInScreen() {
  const router = useRouter();
  const start = useSignupStore((s) => s.start);
  const rider = getConfig().app === 'rider';
  const dark = rider;

  const open = (mode: 'signin' | 'signup') => {
    start(mode);
    router.push('/otp');
  };

  return (
    <LoginScreen
      appName="iTrike"
      badge={rider ? 'Rider' : undefined}
      tone={rider ? 'dark' : 'light'}
      tagline={rider ? 'Sign in to start your shift and take bookings from your terminal.' : 'Sign in to book a tricycle from your TODA in seconds.'}
      highlights={
        rider
          ? [
              { icon: 'list-outline', label: 'Fair queue' },
              { icon: 'flash-outline', label: 'Live dispatch' },
              { icon: 'wallet-outline', label: 'Instant wallet' },
            ]
          : [
              { icon: 'shield-checkmark-outline', label: 'TODA-verified drivers' },
              { icon: 'navigate-outline', label: 'Live tracking' },
              { icon: 'alert-circle-outline', label: 'SOS ready' },
            ]
      }
      footer={
        <View className="gap-5">
          <View className="flex-row items-center gap-3">
            <View className={`h-px flex-1 ${dark ? 'bg-white/10' : 'bg-slate-200'}`} />
            <Text className={`text-xs font-medium uppercase tracking-[1.5px] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>or</Text>
            <View className={`h-px flex-1 ${dark ? 'bg-white/10' : 'bg-slate-200'}`} />
          </View>

          <Pressable
            onPress={() => open('signin')}
            accessibilityRole="button"
            className={`h-14 flex-row items-center justify-center gap-2 rounded-2xl border active:opacity-80 ${
              dark ? 'border-white/15 bg-white/[0.03]' : 'border-slate-200 bg-white'
            }`}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={dark ? '#E2E8F0' : '#0F1E36'} />
            <Text className={`text-base font-semibold ${dark ? 'text-slate-100' : 'text-brand-navy'}`}>Sign in with a texted code</Text>
          </Pressable>

          <Pressable onPress={() => open('signup')} accessibilityRole="link" hitSlop={8} className="flex-row flex-wrap justify-center self-center py-1">
            <Text className={`text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{rider ? 'New driver? ' : 'New to iTrike? '}</Text>
            <Text className="text-sm font-bold text-brand-amber">{rider ? 'Apply to drive' : 'Create an account'}</Text>
          </Pressable>
        </View>
      }
    />
  );
}
