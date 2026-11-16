import { View } from "react-native";
import { AuthBackButton } from "@/components/auth/AuthBackButton";
import { ProgressBar } from "@/components/ui/ProgressBar";

type RegisterStepHeaderProps = {
  stepIndex: number;
  totalSteps: number;
  backLabel: string;
  progressLabel: string;
  onBack: () => void;
};

/**
 * Back chevron + the same ProgressBar used by onboarding's
 * OnboardingStep (same size/color/track — bg-primary indicator over a
 * muted track, h-2 rounded-full), instead of a bespoke 3-segment bar.
 * The visible "Passo X de 3" text was dropped per the user's earlier
 * request — kept only as an accessibility label on the bar, so the
 * step is still announced to screen readers.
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
      <AuthBackButton label={backLabel} onPress={onBack} />
      <View accessibilityLabel={progressLabel}>
        <ProgressBar value={stepIndex + 1} goal={totalSteps} indicatorClassName="bg-primary" />
      </View>
    </View>
  );
}
