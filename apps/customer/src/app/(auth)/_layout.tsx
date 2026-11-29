import { AuthStack } from '@itrike/shared';
import { Stack } from 'expo-router';

// The screen a signed-out user lands on when sent to this group.
export const unstable_settings = { anchor: 'sign-in' };

/** Shared sign-in and sign-up screens, plus the first-launch intro (welcome) of the passenger app. */
export default function AuthLayout() {
  return (
    <AuthStack>
      <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
    </AuthStack>
  );
}
