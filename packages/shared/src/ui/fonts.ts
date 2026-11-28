import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';

/**
 * Loads the iPasada typeface, Plus Jakarta Sans. Use the font-jakarta* classes from the
 * shared Tailwind preset (one family per weight; don't add font-bold on top of them).
 * Returns true once the app can draw text: loaded, or failed (then the system font is used).
 */
export function useBrandFonts(): boolean {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  return loaded || !!error;
}
