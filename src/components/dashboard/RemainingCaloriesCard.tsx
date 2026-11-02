import { View } from "react-native";
import { Card } from "@/components/ui/Card";
import { AppText } from "@/components/ui/AppText";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useLocale } from "@/i18n";
import { formatNumber } from "@/lib/format-number";

type RemainingCaloriesCardProps = {
  consumed: number;
  goal: number | null | undefined;
};

export function RemainingCaloriesCard({
  consumed,
  goal,
}: RemainingCaloriesCardProps) {
  const { t } = useLocale();
  const remaining = goal != null ? Math.max(goal - consumed, 0) : null;
  const aboveGoal = goal != null ? Math.max(consumed - goal, 0) : 0;

  return (
    <Card className="gap-4">
      <AppText variant="caption" color="mutedForeground">
        {t("dashboard.remainingCalories.title")}
      </AppText>

      <View className="flex-row items-center gap-4">
        <View className="gap-1">
          <View className="flex-row items-baseline gap-1.5">
            <AppText variant="numberXl">{formatNumber(remaining ?? 0)}</AppText>
            <AppText variant="bodySm" color="mutedForeground">
              kcal
            </AppText>
          </View>
          {aboveGoal > 0 && (
            <AppText variant="caption" color="mutedForeground">
              {t("dashboard.remainingCalories.aboveGoal", {
                value: formatNumber(aboveGoal),
              })}
            </AppText>
          )}
        </View>
        {goal != null && (
          <ProgressBar
            value={consumed}
            goal={goal}
            indicatorClassName="bg-energy-intake"
            className="flex-1"
          />
        )}
      </View>

      {goal != null && (
        <View className="flex-row items-start justify-between pt-2">
          <View className="items-start gap-1">
            <AppText variant="caption" color="mutedForeground">
              {t("dashboard.remainingCalories.consumedLabel")}
            </AppText>
            <View className="flex-row items-baseline gap-1">
              <AppText variant="numberMd">{formatNumber(consumed)}</AppText>
              <AppText variant="caption" color="mutedForeground">
                kcal
              </AppText>
            </View>
          </View>
          <View className="items-start gap-1">
            <AppText variant="caption" color="mutedForeground">
              {t("dashboard.remainingCalories.goalLabel")}
            </AppText>
            <View className="flex-row items-baseline gap-1">
              <AppText variant="numberMd">{formatNumber(goal)}</AppText>
              <AppText variant="caption" color="mutedForeground">
                kcal
              </AppText>
            </View>
          </View>
        </View>
      )}
    </Card>
  );
}
