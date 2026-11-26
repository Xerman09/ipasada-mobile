import { Stack } from 'expo-router';

// The screen an applying driver lands on when sent to this group.
export const unstable_settings = { anchor: 'status' };

/** Driver application: a status hub plus the four steps it links to. */
export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0F1E36' },
        headerTintColor: '#FFFFFF',
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: '#0F1E36' },
      }}
    >
      <Stack.Screen name="status" options={{ title: 'Driver application' }} />
      <Stack.Screen name="profile" options={{ title: 'Step 1 of 4 · Profile' }} />
      <Stack.Screen name="liveness" options={{ title: 'Step 2 of 4 · Selfie check' }} />
      <Stack.Screen name="documents" options={{ title: 'Step 3 of 4 · Documents' }} />
      <Stack.Screen name="vehicle" options={{ title: 'Step 4 of 4 · Tricycle' }} />
    </Stack>
  );
}
