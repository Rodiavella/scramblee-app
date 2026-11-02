import { View } from "react-native";
import type { DailyMetric } from "@/types/dailyMetric";
import { useLocale } from "@/i18n";
import { formatLitersValue } from "@/lib/hydration";
import { MetricMiniCard } from "./MetricMiniCard";

type DayMetricsCardProps = {
  metric: DailyMetric | undefined;
  waterGoalMl: number | null;
  stepsGoal: number | null;
  onAddWater: () => void;
  onEditSteps: () => void;
};

export function DayMetricsCard({
  metric,
  waterGoalMl,
  stepsGoal,
  onAddWater,
  onEditSteps,
}: DayMetricsCardProps) {
  const { t } = useLocale();
  const hasSteps = metric?.steps != null;

  return (
    <View className="flex-row gap-4">
      <MetricMiniCard
        title={t("dashboard.metrics.waterLabel")}
        value={metric?.waterMl ?? 0}
        goal={waterGoalMl}
        unit="L"
        indicatorColor="water"
        actionLabel={t("common.add")}
        onAction={onAddWater}
        isEditing={false}
        formatValue={formatLitersValue}
        progressKey="dashboard.metric.water"
      />
      <MetricMiniCard
        title={t("dashboard.metrics.stepsLabel")}
        value={metric?.steps ?? 0}
        goal={stepsGoal}
        unit=""
        indicatorColor="steps"
        actionLabel={hasSteps ? t("common.edit") : t("common.add")}
        onAction={onEditSteps}
        isEditing={hasSteps}
        progressKey="dashboard.metric.steps"
      />
    </View>
  );
}
