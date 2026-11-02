import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useLocale } from "@/i18n";
import { formatWeekdayShort } from "@/lib/locale";
import { parseDateOnly } from "@/lib/date-utils";
import { formatNumber } from "@/lib/format-number";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { WeeklyBalanceDay } from "@/types/weeklyBalance";

/**
 * Ported 1:1 from fitmate-frontend's goal-trend-card.tsx (the "Média dos
 * últimos 7 dias" section) — plain Views with absolute top/height instead
 * of divs with inline style, no SVG/chart library needed (confirmed in the
 * plan: the web version itself is already just divs).
 */

const CHART_HEIGHT = 96;
const ZERO_LINE_RATIO = 0.3;
const PADDING_FACTOR = 1.15;
const MIN_BAR_PX = 4;
const ZERO_LABEL_HEIGHT = 16;

type WeeklyBalanceChartProps = {
  pastDays: WeeklyBalanceDay[];
  todayDay: WeeklyBalanceDay | null;
  plannedBalance: number | null;
  createdAtDay: string | null;
  averageRounded: number | null;
  onOpenDay: (date: string) => void;
};

export function WeeklyBalanceChart({
  pastDays,
  todayDay,
  plannedBalance,
  createdAtDay,
  averageRounded,
  onOpenDay,
}: WeeklyBalanceChartProps) {
  const { t, locale } = useLocale();

  const scaleCap =
    plannedBalance != null && plannedBalance !== 0
      ? Math.abs(plannedBalance) * 2
      : null;
  const clampValue = (value: number | null) => {
    if (value == null) return null;
    if (scaleCap == null) return value;
    return Math.sign(value) * Math.min(Math.abs(value), scaleCap);
  };
  const clampedPast = pastDays.map((day) => clampValue(day.balance));
  const clampedToday = todayDay ? clampValue(todayDay.balance) : null;
  const clampedPlanned = clampValue(plannedBalance);

  const allClamped = [...clampedPast, clampedToday, clampedPlanned];
  const positives = allClamped.filter(
    (value): value is number => value != null && value > 0,
  );
  const negatives = allClamped.filter(
    (value): value is number => value != null && value < 0,
  );

  const paddedPositive =
    positives.length > 0 ? Math.max(...positives) * PADDING_FACTOR : 0;
  const paddedNegative =
    negatives.length > 0
      ? Math.max(...negatives.map((value) => -value)) * PADDING_FACTOR
      : 0;
  const positiveAreaPx =
    positives.length === 0
      ? 0
      : negatives.length === 0
        ? CHART_HEIGHT
        : CHART_HEIGHT * ZERO_LINE_RATIO;

  function tipFromTopPx(value: number): number {
    if (value > 0 && paddedPositive > 0) {
      return positiveAreaPx * (1 - value / paddedPositive);
    }
    if (value < 0 && paddedNegative > 0) {
      return (
        positiveAreaPx +
        (-value / paddedNegative) * (CHART_HEIGHT - positiveAreaPx)
      );
    }
    return positiveAreaPx;
  }

  function barRect(value: number | null): { top: number; height: number } {
    if (value == null || value === 0) {
      return { top: positiveAreaPx, height: 0 };
    }
    const tip = tipFromTopPx(value);
    let top = value > 0 ? tip : positiveAreaPx;
    let height = value > 0 ? positiveAreaPx - tip : tip - positiveAreaPx;
    if (height < MIN_BAR_PX) {
      height = MIN_BAR_PX;
      if (value > 0) top = positiveAreaPx - MIN_BAR_PX;
    }
    return { top, height };
  }

  return (
    <View className="gap-3 border-t border-border pt-5">
      <AppText variant="caption" color="mutedForeground">
        {t("dashboard.goalTrend.averageTitle")}
      </AppText>

      {averageRounded != null &&
        (averageRounded === 0 ? (
          <AppText variant="bodyMd" style={{ fontFamily: fontFamily.semibold }}>
            {t("dashboard.goalTrend.neutralPerDay")}
          </AppText>
        ) : (
          <View className="flex-row items-baseline gap-1.5">
            <AppText variant="numberLg">
              {formatNumber(Math.abs(averageRounded))}
            </AppText>
            <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
              {t(
                averageRounded < 0
                  ? "dashboard.goalTrend.deficitPerDay"
                  : "dashboard.goalTrend.surplusPerDay",
              )}
            </AppText>
          </View>
        ))}

      <View style={{ height: CHART_HEIGHT, position: "relative" }}>
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: positiveAreaPx,
            borderTopWidth: 1,
            borderColor: colors.border,
          }}
        />
        <AppText
          variant="caption"
          color="mutedForeground"
          style={{
            position: "absolute",
            right: 0,
            top: positiveAreaPx - ZERO_LABEL_HEIGHT,
          }}
        >
          0
        </AppText>

        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            flexDirection: "row",
          }}
        >
          <View
            style={{
              flex: 7,
              position: "relative",
              flexDirection: "row",
              gap: 8,
              paddingRight: 4,
            }}
          >
            {plannedBalance != null && (
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: tipFromTopPx(plannedBalance),
                  borderTopWidth: 1,
                  borderStyle: "dashed",
                  borderColor: colors.primary,
                }}
              />
            )}
            {pastDays.map((day, index) => {
              const { top, height } = barRect(clampedPast[index]);
              const beforeAccount =
                createdAtDay != null && day.date < createdAtDay;
              return (
                <Pressable
                  key={day.date}
                  disabled={beforeAccount}
                  onPress={() => onOpenDay(day.date)}
                  style={{ flex: 1, position: "relative" }}
                >
                  <View
                    style={{
                      position: "absolute",
                      left: "16.667%",
                      width: "66.667%",
                      top,
                      height,
                      borderRadius: 2,
                      backgroundColor: colors.mutedForeground,
                      opacity: beforeAccount ? 0.35 : 1,
                    }}
                  />
                </Pressable>
              );
            })}
          </View>

          <View
            style={{
              width: 0,
              height: CHART_HEIGHT,
              borderLeftWidth: 1,
              borderStyle: "dashed",
              borderColor: colors.border,
            }}
          />

          <Pressable
            disabled={!todayDay}
            onPress={() => todayDay && onOpenDay(todayDay.date)}
            style={{ flex: 1, position: "relative", paddingLeft: 4 }}
          >
            {todayDay && (
              <View
                style={{
                  position: "absolute",
                  left: "16.667%",
                  width: "66.667%",
                  ...barRect(clampedToday),
                  borderRadius: 2,
                  borderWidth: 2,
                  borderStyle: "dashed",
                  borderColor: colors.mutedForeground,
                }}
              />
            )}
          </Pressable>
        </View>
      </View>

      <View className="flex-row">
        <View style={{ flex: 7, flexDirection: "row", gap: 8, paddingRight: 4 }}>
          {pastDays.map((day) => (
            <AppText
              key={day.date}
              variant="caption"
              color="mutedForeground"
              style={{ flex: 1, textAlign: "center" }}
            >
              {formatWeekdayShort(parseDateOnly(day.date), locale)}
            </AppText>
          ))}
        </View>
        <View style={{ width: 0 }} />
        <AppText
          variant="caption"
          style={{ flex: 1, paddingLeft: 4, textAlign: "center", fontFamily: fontFamily.semibold }}
        >
          {t("dashboard.goalTrend.today")}
        </AppText>
      </View>

      <View className="flex-row flex-wrap items-center gap-4">
        {plannedBalance != null && (
          <View className="flex-row items-center gap-1.5">
            <View
              style={{
                width: 12,
                height: 0,
                borderTopWidth: 1,
                borderStyle: "dashed",
                borderColor: colors.primary,
              }}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("dashboard.goalTrend.plannedDeficitLegend", {
                value: formatNumber(Math.abs(Math.round(plannedBalance))),
              })}
            </AppText>
          </View>
        )}
        <View className="gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <View
              className="size-2.5 rounded-xsm border border-dashed"
              style={{ borderColor: colors.mutedForeground }}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("dashboard.goalTrend.inProgressLegend")}
            </AppText>
          </View>
          <AppText
            variant="caption"
            color="mutedForeground"
            style={{ paddingLeft: 16 }}
          >
            {t("dashboard.goalTrend.outOfAverage")}
          </AppText>
        </View>
      </View>
    </View>
  );
}
