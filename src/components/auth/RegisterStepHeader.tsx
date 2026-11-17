import { View } from "react-native";
import { ProgressBar } from "@/components/ui/ProgressBar";

type RegisterStepHeaderProps = {
  stepIndex: number;
  totalSteps: number;
  progressLabel: string;
};

export function RegisterStepHeader({ stepIndex, totalSteps, progressLabel }: RegisterStepHeaderProps) {
  return (
    <View accessibilityLabel={progressLabel}>
      <ProgressBar value={stepIndex + 1} goal={totalSteps} indicatorClassName="bg-primary" />
    </View>
  );
}
