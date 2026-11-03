import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useLocale } from "@/i18n";

export const ONBOARDING_TOTAL_STEPS = 11;

type OnboardingStepProps = {
  step?: number;
  title: string;
  subtitle?: string;
  children: ReactNode;
  onNext: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
  onBack?: () => void;
  backLabel?: string;
};

/** Ported from fitmate-frontend's components/onboarding/onboarding-step.tsx
 * — progress bar + title/subtitle + scrollable content + a fixed footer
 * with Back/Next, matching the "sem caixa" (no Card) look the web settled
 * on for onboarding. */
export function OnboardingStep({
  step,
  title,
  subtitle,
  children,
  onNext,
  nextDisabled = false,
  nextLabel,
  onBack,
  backLabel,
}: OnboardingStepProps) {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-5 pb-4">
        <View style={{ height: insets.top + 16 }} />
        {step != null && <ProgressBar value={step} goal={ONBOARDING_TOTAL_STEPS} indicatorClassName="bg-primary" />}

        <View className="gap-2">
          <AppText variant="headingXl">{title}</AppText>
          {subtitle && (
            <AppText variant="bodyMd" color="mutedForeground">
              {subtitle}
            </AppText>
          )}
        </View>

        <View className="flex-1 gap-8">{children}</View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 24 }} className="flex-row gap-3 bg-background px-5 pt-2">
        {onBack && <Button label={backLabel ?? t("common.back")} variant="ghost" onPress={onBack} />}
        <Button label={nextLabel ?? t("common.continue")} className="flex-1" disabled={nextDisabled} onPress={onNext} />
      </View>
    </View>
  );
}
