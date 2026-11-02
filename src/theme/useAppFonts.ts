import {
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  useFonts,
} from "@expo-google-fonts/nunito";

/**
 * Keys must match src/theme/typography.ts's fontFamily values exactly —
 * the key passed to useFonts() becomes the usable fontFamily string.
 */
export function useAppFonts(): [boolean, Error | null] {
  return useFonts({
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });
}
