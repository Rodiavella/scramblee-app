import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";

type BrandMarkProps = {
  size?: number;
};

/**
 * Standalone placeholder wordmark tile ("S" on a rounded square) — the
 * app has no real logo asset yet (assets/images/icon.png is still the
 * Expo template default), so this renders the monogram directly from
 * design tokens instead of an image.
 */
export function BrandMark({ size = 88 }: BrandMarkProps) {
  return (
    <View
      className="items-center justify-center self-center rounded-2xl bg-card"
      style={{ width: size, height: size }}
    >
      <AppText variant="numberXl" color="primary">
        S
      </AppText>
    </View>
  );
}
