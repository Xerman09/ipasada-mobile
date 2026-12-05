import { Stack } from 'expo-router';
import type { ReactNode } from 'react';

import { getConfig } from '../config';
import { useTheme } from '../theme/themeStore';

/**
 * The signed-out screens of either app: sign-in, then code, consent and details for a new account,
 * and the full legal documents. `children` adds app-only screens (the passenger app's intro).
 */
export function AuthStack({ children }: { children?: ReactNode }) {
  const dark = getConfig().app === 'rider';
  const { colors } = useTheme();
  // The rider app stays navy until its own light mode (dark-mode phase 6).
  const background = dark ? '#0F1E36' : colors.canvas;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: background },
        headerTintColor: dark ? '#FFFFFF' : colors.ink,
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
      <Stack.Screen name="legal" />
      {children}
    </Stack>
  );
}
