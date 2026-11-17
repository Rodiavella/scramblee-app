import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";

type BrandMarkProps = {
  size?: number;
};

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
