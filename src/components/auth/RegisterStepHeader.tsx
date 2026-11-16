import { ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { colors } from "@/theme/colors";

type RegisterStepHeaderProps = {
  stepIndex: number;
  totalSteps: number;
  backLabel: string;
  progressLabel: string;
  onBack: () => void;
};

/**
 * Back chevron + the 3-segment progress bar from the prototype. The
 * visible "Passo X de 3" text was dropped per the user's request — kept
 * only as an accessibility label on the segment row, so the step is
 * still announced to screen readers.
 */
export function RegisterStepHeader({
  stepIndex,
  totalSteps,
  backLabel,
  progressLabel,
  onBack,
}: RegisterStepHeaderProps) {
  return (
    <View className="gap-4">
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        className="-ml-1 size-8 items-center justify-center"
      >
        <ChevronLeft size={22} color={colors.foreground} />
      </Pressable>
      <View className="flex-row gap-1.5" accessibilityLabel={progressLabel}>
        {Array.from({ length: totalSteps }, (_, index) => (
          <View
            key={index}
            className="h-1 flex-1 rounded-full"
            style={{ backgroundColor: index <= stepIndex ? colors.foreground : colors.muted }}
          />
        ))}
      </View>
    </View>
  );
}
