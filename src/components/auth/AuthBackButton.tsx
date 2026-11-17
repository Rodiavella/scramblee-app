import { ChevronLeft } from "lucide-react-native";
import { Pressable } from "react-native";
import { colors } from "@/theme/colors";

type AuthBackButtonProps = {
  label: string;
  onPress: () => void;
};

export function AuthBackButton({ label, onPress }: AuthBackButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="-ml-1 size-8 items-center justify-center"
    >
      <ChevronLeft size={22} color={colors.foreground} />
    </Pressable>
  );
}
