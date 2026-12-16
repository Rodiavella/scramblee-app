import { View } from "react-native";
import type { DailyMetric } from "@/types/dailyMetric";
import { Card } from "@/components/ui/Card";
import { AppText } from "@/components/ui/AppText";
import { StepsPermissionNotice } from "./StepsPermissionNotice";
import { useLocale } from "@/i18n";
import { formatLitersValue } from "@/lib/hydration";
import { useSteps } from "@/steps/StepsProvider";
import { MetricMiniCard } from "./MetricMiniCard";

type DayMetricsCardProps = {
  metric: DailyMetric | undefined;
  waterGoalMl: number | null;
  stepsGoal: number | null;
  onAddWater: () => void;
  onEditSteps: () => void;
};

export function DayMetricsCard({ metric, waterGoalMl, stepsGoal, onAddWater, onEditSteps }: DayMetricsCardProps) {
  const { t } = useLocale();
  const steps = useSteps();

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
      {steps.status === "manual" ? (
        <MetricMiniCard
          title={t("dashboard.metrics.stepsLabel")}
          value={metric?.steps ?? 0}
          goal={stepsGoal}
          unit=""
          indicatorColor="steps"
          actionLabel={metric?.steps != null ? t("common.edit") : t("common.add")}
          onAction={onEditSteps}
          isEditing={metric?.steps != null}
          progressKey="dashboard.metric.steps"
        />
      ) : steps.status === "granted" ? (
        <MetricMiniCard
          title={t("dashboard.metrics.stepsLabel")}
          value={steps.todaySteps ?? 0}
          goal={stepsGoal}
          unit=""
          indicatorColor="steps"
          progressKey="dashboard.metric.steps"
        />
      ) : steps.status !== "disabled" ? (
        <Card className="flex-1 gap-3">
          <AppText variant="caption" color="mutedForeground">
            {t("dashboard.metrics.stepsLabel")}
          </AppText>
          <StepsPermissionNotice status={steps.status} onRequestPermission={steps.requestPermission} />
        </Card>
      ) : null}
    </View>
  );
}
