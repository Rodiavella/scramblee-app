import { View } from "react-native";
import { ProgressBar } from "@/components/ui/ProgressBar";

type RegisterStepHeaderProps = {
  stepIndex: number;
  totalSteps: number;
  progressLabel: string;
};

/**
 * Same ProgressBar onboarding's OnboardingStep uses (h-2, rounded-full,
 * muted track, bg-primary indicator), sitting at the very top of the
 * screen — no back chevron above it anymore, per the user's request.
 * The visible "Passo X de 3" text stays dropped, kept only as an
 * accessibility label on the bar so the step is still announced to
 * screen readers.
 */
export function RegisterStepHeader({ stepIndex, totalSteps, progressLabel }: RegisterStepHeaderProps) {
  return (
    <View accessibilityLabel={progressLabel}>
      <ProgressBar value={stepIndex + 1} goal={totalSteps} indicatorClassName="bg-primary" />
    </View>
  );
}
