import { View } from "react-native";
import { useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { WeeklyBalanceChart } from "@/components/dashboard/WeeklyBalanceChart";
import { useLocale } from "@/i18n";
import { toDateOnlyString } from "@/lib/date-utils";
import { formatWeekdayLong } from "@/lib/locale";
import { DELTA_RANGE, weeklyChangeKg } from "@/lib/goal-calculator";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { WeeklyBalanceDay } from "@/types/weeklyBalance";

/**
 * Ported from fitmate-frontend's goal-trend-card.tsx. One remaining
 * deliberate gap vs. the web version (decision D / "no fake
 * destinations"): tapping a day's bar does nothing — the web opens the
 * food diary for that day, but there's no diary screen with a
 * selected-day concept here yet.
 *
 * The header (objective name + days-until-check-in badge) and the GET/
 * TMB row used to live at the top of this card — they were moved into
 * RemainingCaloriesCard per the user's request, so this card now starts
 * directly with the trend/pace section.
 */

const WEEKLY_RATE_SCALE_MAX = weeklyChangeKg(DELTA_RANGE.max);
const PACE_MARKER_SIZE = { width: 4, height: 14 };

function formatSignedKg(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const formatted = Math.abs(rounded).toFixed(1).replace(".", ",");
  if (rounded > 0) return `+${formatted}`;
  if (rounded < 0) return `-${formatted}`;
  return formatted;
}

type GoalTrendCardProps = {
  plannedBalance: number | null;
  days: WeeklyBalanceDay[];
  updatedAt: string | null;
  checkInPaceKgPerWeek?: number | null;
};

export function GoalTrendCard({
  plannedBalance,
  days,
  updatedAt,
  checkInPaceKgPerWeek,
}: GoalTrendCardProps) {
  const { t, locale } = useLocale();
  const { user } = useAuth();

  const today = toDateOnlyString(new Date());
  const createdAtDay = user ? toDateOnlyString(new Date(user.createdAt)) : null;

  const pastDays = days.filter((day) => day.date !== today);
  const todayDay = days.find((day) => day.date === today) ?? null;

  const recordedPastDays = pastDays.filter(
    (day) => day.hasRecord && day.balance != null,
  );
  const avgBalance =
    recordedPastDays.length > 0
      ? recordedPastDays.reduce((sum, day) => sum + (day.balance ?? 0), 0) /
        recordedPastDays.length
      : null;

  const realWeeklyRateKg =
    checkInPaceKgPerWeek ?? (avgBalance != null ? weeklyChangeKg(avgBalance) : null);
  const plannedWeeklyRateKg =
    plannedBalance != null ? weeklyChangeKg(plannedBalance) : null;

  const averageRounded = avgBalance != null ? Math.round(avgBalance) : null;

  const updatedLabel =
    updatedAt != null ? formatWeekdayLong(new Date(updatedAt), locale) : null;

  const paceMarkerPercent =
    plannedWeeklyRateKg != null
      ? Math.min((Math.abs(plannedWeeklyRateKg) / WEEKLY_RATE_SCALE_MAX) * 100, 100)
      : null;

  return (
    <Card className="gap-5">
      {plannedBalance != null && (
        <>
          <View className="gap-3">
            <View className="flex-row items-baseline justify-between">
              <View className="gap-1">
                <AppText variant="caption" color="mutedForeground">
                  {t("dashboard.goalTrend.trendLabel")}
                </AppText>
                <View className="flex-row items-baseline gap-1">
                  <AppText variant="numberMd">
                    {realWeeklyRateKg != null
                      ? formatSignedKg(realWeeklyRateKg)
                      : "—"}
                  </AppText>
                  <AppText
                    variant="caption"
                    color="mutedForeground"
                    style={{ fontFamily: fontFamily.bold }}
                  >
                    {t("dashboard.goalTrend.weeklyUnit")}
                  </AppText>
                </View>
              </View>

              {plannedWeeklyRateKg != null && (
                <View className="flex-row items-baseline gap-1">
                  <AppText variant="caption" color="mutedForeground">
                    {t("dashboard.goalTrend.plannedLabel")}
                  </AppText>
                  <AppText variant="numberMd">
                    {formatSignedKg(plannedWeeklyRateKg)}
                  </AppText>
                  <AppText
                    variant="caption"
                    color="mutedForeground"
                    style={{ fontFamily: fontFamily.bold }}
                  >
                    {t("dashboard.goalTrend.weeklyUnit")}
                  </AppText>
                </View>
              )}
            </View>

            <View style={{ position: "relative" }}>
              <ProgressBar
                value={realWeeklyRateKg != null ? Math.abs(realWeeklyRateKg) : 0}
                goal={WEEKLY_RATE_SCALE_MAX}
                indicatorClassName="bg-muted-foreground"
              />
              {paceMarkerPercent != null && (
                <View
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: `${paceMarkerPercent}%`,
                    width: PACE_MARKER_SIZE.width,
                    height: PACE_MARKER_SIZE.height,
                    borderRadius: PACE_MARKER_SIZE.width / 2,
                    backgroundColor: colors.primary,
                    transform: [
                      { translateX: -PACE_MARKER_SIZE.width / 2 },
                      { translateY: -PACE_MARKER_SIZE.height / 2 },
                    ],
                  }}
                />
              )}
            </View>
          </View>

          <WeeklyBalanceChart
            pastDays={pastDays}
            todayDay={todayDay}
            plannedBalance={plannedBalance}
            createdAtDay={createdAtDay}
            averageRounded={averageRounded}
            onOpenDay={() => {}}
          />
        </>
      )}

      {updatedLabel != null && (
        <AppText variant="caption" color="mutedForeground">
          {t("dashboard.goalTrend.updatedAt", { weekday: updatedLabel })}
        </AppText>
      )}
    </Card>
  );
}
