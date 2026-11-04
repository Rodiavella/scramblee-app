import { CircleAlert } from "lucide-react-native";
import { router } from "expo-router";
import { View } from "react-native";
import { Card } from "@/components/ui/Card";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { InfoTip } from "@/components/ui/InfoTip";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useLocale } from "@/i18n";
import { formatNumber } from "@/lib/format-number";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Goal } from "@/types/goal";

type RemainingCaloriesCardProps = {
  consumed: number;
  goal: number | null | undefined;
  objective: Goal | null;
  daysUntilCheckIn: number | null;
  tdee: number | null;
  basal: number | null;
};

/**
 * The top of this card used to be GoalTrendCard's own header (objective
 * name + days-until-check-in + GET/TMB) — moved here per the user's
 * request, right above "Calorias Restantes", with the GET/TMB row
 * trimmed to just the abbreviation (+ its tooltip) instead of the full
 * "Gasto Energético Total (GET)" text. GoalTrendCard keeps the trend/
 * chart section below it on the dashboard, now without its own header.
 */
export function RemainingCaloriesCard({
  consumed,
  goal,
  objective,
  daysUntilCheckIn,
  tdee,
  basal,
}: RemainingCaloriesCardProps) {
  const { t } = useLocale();
  const remaining = goal != null ? Math.max(goal - consumed, 0) : null;
  const aboveGoal = goal != null ? Math.max(consumed - goal, 0) : 0;

  return (
    <Card className="gap-4">
      {objective != null && (
        <View>
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1 gap-1">
              <AppText variant="caption" color="mutedForeground">
                {t("dashboard.goalTrend.title")}
              </AppText>
            </View>

            {daysUntilCheckIn === 0 ? (
              <Button
                label={t("dashboard.goalTrend.makeCheckInAction")}
                variant="primary"
                size="sm"
                className="shrink-0"
                onPress={() => router.push("/check-in")}
              />
            ) : (
              daysUntilCheckIn != null && (
                <View className="flex-row shrink-0 items-center gap-1 rounded-full bg-muted px-3 py-1.5">
                  {daysUntilCheckIn === 1 && (
                    <CircleAlert size={14} color={colors.foreground} />
                  )}
                  <AppText variant="caption" style={{ fontFamily: fontFamily.bold }}>
                    {daysUntilCheckIn === 1
                      ? t("dashboard.goalTrend.checkInTomorrow")
                      : t("dashboard.goalTrend.checkInInDays", {
                          count: String(daysUntilCheckIn),
                        })}
                  </AppText>
                </View>
              )
            )}
          </View>

          <View className="mt-1 flex-row gap-4">
            <View className="flex-1 gap-1">
              <AppText variant="headingLg">
                {t(`dashboard.goal.types.${objective}`)}
              </AppText>
            </View>
            <View className="flex-1 gap-1" />
          </View>

          <View className="mt-6 flex-row gap-4">
            <View className="flex-1 gap-1 rounded-md bg-muted p-4">
              <View className="flex-row items-center gap-1">
                <AppText variant="caption" color="mutedForeground">
                  {t("dashboard.goalTrend.expenditureAbbrShort")}
                </AppText>
                <InfoTip label={t("dashboard.goalTrend.expenditureInfo")}>
                  {t("dashboard.goalTrend.expenditureInfo")}
                </InfoTip>
              </View>
              <View className="flex-row items-baseline gap-1">
                <AppText variant="numberMd">
                  {tdee != null ? formatNumber(tdee) : "—"}
                </AppText>
                <AppText
                  variant="caption"
                  color="mutedForeground"
                  style={{ fontFamily: fontFamily.bold }}
                >
                  kcal
                </AppText>
              </View>
            </View>

            <View className="flex-1 gap-1 rounded-md bg-muted p-4">
              <View className="flex-row items-center gap-1">
                <AppText variant="caption" color="mutedForeground">
                  {t("dashboard.goalTrend.basalAbbrShort")}
                </AppText>
                <InfoTip label={t("dashboard.goalTrend.basalInfo")}>
                  {t("dashboard.goalTrend.basalInfo")}
                </InfoTip>
              </View>
              <View className="flex-row items-baseline gap-1">
                <AppText variant="numberMd">
                  {basal != null ? formatNumber(basal) : "—"}
                </AppText>
                <AppText
                  variant="caption"
                  color="mutedForeground"
                  style={{ fontFamily: fontFamily.bold }}
                >
                  kcal
                </AppText>
              </View>
            </View>
          </View>
        </View>
      )}

      <View className={objective != null ? "gap-4 border-t border-border pt-4" : "gap-4"}>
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
      </View>
    </Card>
  );
}
