import { useTheme } from '@itrike/shared';
import { Stack } from 'expo-router';

import { useTl } from '../../i18n';

// The screen an applying driver lands on when sent to this group. Not "status": the Metro
// dev server answers /status itself, so reloading the page there would not open the app.
export const unstable_settings = { anchor: 'application' };

/** Driver application: a status hub plus the four steps it links to. */
export default function OnboardingLayout() {
  const { isDark, colors } = useTheme();
  const tl = useTl();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: isDark ? colors.surface : '#0F1E36' },
        headerTintColor: isDark ? colors.ink : '#FFFFFF',
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="application"options={{ title: tl('Driver application') }} />
      <Stack.Screen name="profile" options={{ title: tl('Step 1 of 4 · Profile') }} />
      <Stack.Screen name="liveness" options={{ title: tl('Step 2 of 4 · Selfie check') }} />
      <Stack.Screen name="documents" options={{ title: tl('Step 3 of 4 · Documents') }} />
      <Stack.Screen name="vehicle" options={{ title: tl('Step 4 of 4 · Tricycle') }} />
      <Stack.Screen name="delete-account" options={{ title: tl('Delete account') }} />
    </Stack>
  );
}
