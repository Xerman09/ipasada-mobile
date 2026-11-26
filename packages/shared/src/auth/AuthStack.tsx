import { Stack } from 'expo-router';

import { getConfig } from '../config';

/** The signed-out screens of either app: sign-in, then code, consent and details for a new account. */
export function AuthStack() {
  const dark = getConfig().app === 'rider';
  const background = dark ? '#0F1E36' : '#F8FAFC';

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: background },
        headerTintColor: dark ? '#FFFFFF' : '#0F1E36',
        headerShadowVisible: false,
        headerTitle: '',
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: background },
      }}
    >
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="otp" />
      <Stack.Screen name="consent" />
      <Stack.Screen name="details" />
    </Stack>
  );
}
