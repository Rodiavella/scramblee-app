import { useState } from "react";
import { router } from "expo-router";
import { ChevronDown, ChevronLeft, ChevronRight, Droplet, Moon } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { MacroDot } from "@/components/ui/MacroDot";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { AddWaterDialog } from "@/components/dashboard/AddWaterDialog";
import {
  dailyMetricQueryKey,
  useTodayDailyMetric,
} from "@/hooks/dashboard/useTodayDailyMetric";
import { useTodayFoodLogs } from "@/hooks/dashboard/useTodayFoodLogs";
import { useTodayGoal } from "@/hooks/dashboard/useTodayGoal";
import { HourRow } from "@/components/food-diary/HourRow";
import { useLocale } from "@/i18n";
import {
  addDays,
  dayRange,
  isSameDay,
  naiveDateTimeHour,
  toDateOnlyString,
} from "@/lib/date-utils";
import { formatDiaryHeaderDate } from "@/lib/locale";
import { calculateWaterGoalMl, formatLitersValue } from "@/lib/hydration";
import { formatNumber } from "@/lib/format-number";
import type { Macro } from "@/lib/macros";
import { nutritionFromLog, sumNutrition } from "@/lib/nutrition";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { FoodLog } from "@/types/foodLog";

const VISIBLE_HOURS = Array.from({ length: 18 }, (_, i) => i + 6);
const COLLAPSED_HOURS = Array.from({ length: 6 }, (_, i) => i);

const MACROS: { key: Macro; indicatorClassName: string }[] = [
  { key: "protein", indicatorClassName: "bg-macro-protein" },
  { key: "carbs", indicatorClassName: "bg-macro-carbs" },
  { key: "fat", indicatorClassName: "bg-macro-fat" },
];

/**
 * Ported from fitmate-frontend's (protected)/food-diary/page.tsx. Scope
 * cut deliberately for this first pass: no shared SelectedDayProvider
 * (this screen keeps its own local `day` state — nothing else reads it
 * yet), no auto-scroll to the current hour on open (would need manual
 * y-offset tracking per row, RN has no scrollIntoView), and no date
 * picker on tapping the header date (no equivalent of the web's
 * <input type="date"> — would need a native picker library not yet
 * installed). Tapping an hour/"+ Adicionar" opens /food-diary/log for
 * that hour; tapping an already-logged item is still a no-op (editing or
 * removing a log has no screen on mobile yet — same "no fake
 * destinations" call already made for GoalTrendCard/WeeklyWorkoutsCard).
 */
export default function DiaryScreen() {
  const { user } = useAuth();
  const { t, locale } = useLocale();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [day, setDay] = useState(() => new Date());
  const [waterDialogOpen, setWaterDialogOpen] = useState(false);
  const [showCollapsed, setShowCollapsed] = useState(false);

  const enabled = !!user;
  const { from, to } = dayRange(day);
  const dateOnly = toDateOnlyString(day);
  const today = new Date();
  const isToday = isSameDay(day, today);

  const logsQuery = useTodayFoodLogs(from, to, enabled);
  const goalByDateQuery = useTodayGoal(dateOnly, from, to, enabled);
  const waterQuery = useTodayDailyMetric(dateOnly, enabled);

  const waterGoalMl =
    user?.preference != null
      ? calculateWaterGoalMl(user.weight, user.preference.waterMlPerKg)
      : null;
  const waterMl = waterQuery.data?.waterMl ?? 0;

  const logs: FoodLog[] = logsQuery.data ?? [];
  const byHour = new Map<number, FoodLog[]>();
  for (const log of logs) {
    const hour = naiveDateTimeHour(log.date);
    const list = byHour.get(hour) ?? [];
    list.push(log);
    byHour.set(hour, list);
  }
  const hasCollapsedLogs = COLLAPSED_HOURS.some(
    (hour) => (byHour.get(hour) ?? []).length > 0,
  );

  const createdAt = user ? new Date(user.createdAt) : null;
  const dayTotals = sumNutrition(logs.map(nutritionFromLog));
  const goal = goalByDateQuery.data;
  const calorieGoal = goal?.calorieGoal ?? 0;
  const overGoal = calorieGoal > 0 && dayTotals.calories > calorieGoal;

  const canGoNext = !isToday;
  const canGoPrev = !createdAt || !isSameDay(day, createdAt);

  function changeDay(delta: number) {
    setDay((current) => addDays(current, delta));
  }

  function invalidateWater() {
    void queryClient.invalidateQueries({ queryKey: dailyMetricQueryKey(dateOnly) });
  }

  function openHour(hour: number) {
    router.push({ pathname: "/food-diary/log", params: { day: dateOnly, hour: String(hour) } });
  }

  const macroValues: Record<Macro, { value: number; goal: number }> = {
    protein: { value: dayTotals.protein, goal: goal?.proteinGoal ?? 0 },
    carbs: { value: dayTotals.carbs, goal: goal?.carbGoal ?? 0 },
    fat: { value: dayTotals.fat, goal: goal?.fatGoal ?? 0 },
  };

  return (
    <View className="flex-1 bg-background">
      <View className="gap-4 px-4 pb-3" style={{ paddingTop: insets.top + 12 }}>
        <View className="flex-row items-center justify-between gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("day.previousAria")}
            disabled={!canGoPrev}
            onPress={() => changeDay(-1)}
            className="size-9 items-center justify-center rounded-full"
            style={{ opacity: canGoPrev ? 1 : 0.35 }}
          >
            <ChevronLeft
              size={20}
              color={canGoPrev ? colors.foreground : colors.mutedForeground}
            />
          </Pressable>

          <AppText variant="headingMd">
            {formatDiaryHeaderDate(day, locale, t)}
          </AppText>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("day.nextAria")}
            disabled={!canGoNext}
            onPress={() => changeDay(1)}
            className="size-9 items-center justify-center rounded-full"
            style={{ opacity: canGoNext ? 1 : 0.35 }}
          >
            <ChevronRight
              size={20}
              color={canGoNext ? colors.foreground : colors.mutedForeground}
            />
          </Pressable>
        </View>

        <Card className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="caption" color="mutedForeground">
              {t("foodDiary.consumed")}
            </AppText>
            <AppText variant="bodySm" style={{ fontVariant: ["tabular-nums"] }}>
              {formatNumber(dayTotals.calories)} / {formatNumber(calorieGoal)}{" "}
              kcal
            </AppText>
          </View>
          <ProgressBar
            value={dayTotals.calories}
            goal={calorieGoal}
            indicatorClassName="bg-energy-intake"
          />
          {overGoal && (
            <AppText variant="caption" color="mutedForeground">
              {t("foodDiary.overGoal", {
                amount: formatNumber(dayTotals.calories - calorieGoal),
              })}
            </AppText>
          )}

          <View className="flex-row gap-2">
            {MACROS.map(({ key, indicatorClassName }) => {
              const { value, goal: macroGoal } = macroValues[key];
              return (
                <View key={key} className="flex-1 gap-1">
                  <View className="flex-row items-center gap-1">
                    <MacroDot macro={key} />
                    <AppText variant="caption" color="mutedForeground">
                      {t(`dashboard.macros.${key}`)}
                    </AppText>
                  </View>
                  <ProgressBar
                    value={value}
                    goal={macroGoal}
                    indicatorClassName={indicatorClassName}
                  />
                  <AppText
                    variant="caption"
                    color="mutedForeground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {formatNumber(value)} / {formatNumber(macroGoal)} g
                  </AppText>
                </View>
              );
            })}
          </View>

          <View className="flex-row items-center justify-between gap-3 border-t border-border pt-3">
            <View className="flex-row items-center gap-2">
              <Droplet size={16} color={colors.water} />
              <AppText variant="caption" color="mutedForeground">
                {formatLitersValue(waterMl)} /{" "}
                {waterGoalMl != null ? formatLitersValue(waterGoalMl) : "—"} L
              </AppText>
            </View>
            <Pressable onPress={() => setWaterDialogOpen(true)}>
              <AppText
                variant="label"
                color="primary"
                style={{ fontFamily: fontFamily.bold }}
              >
                {t("common.add")}
              </AppText>
            </Pressable>
          </View>
        </Card>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-4 pb-6">
        <Pressable
          onPress={() => setShowCollapsed((value) => !value || hasCollapsedLogs)}
          className="flex-row items-center gap-2 border-t border-border py-2"
        >
          <Moon size={16} color={colors.mutedForeground} />
          <AppText variant="bodySm" color="mutedForeground">
            00:00 – 05:00
          </AppText>
          <ChevronDown
            size={16}
            color={colors.mutedForeground}
            style={{
              transform: [
                { rotate: showCollapsed || hasCollapsedLogs ? "180deg" : "0deg" },
              ],
            }}
          />
        </Pressable>

        {(showCollapsed || hasCollapsedLogs) &&
          COLLAPSED_HOURS.map((hour) => (
            <HourRow
              key={hour}
              hour={hour}
              logs={byHour.get(hour) ?? []}
              isToday={isToday}
              currentHour={today.getHours()}
              onOpen={() => openHour(hour)}
              onEditLog={() => {}}
            />
          ))}

        {VISIBLE_HOURS.map((hour) => (
          <HourRow
            key={hour}
            hour={hour}
            logs={byHour.get(hour) ?? []}
            isToday={isToday}
            currentHour={today.getHours()}
            onOpen={() => openHour(hour)}
            onEditLog={() => {}}
          />
        ))}
      </ScrollView>

      <AddWaterDialog
        open={waterDialogOpen}
        onOpenChange={setWaterDialogOpen}
        date={dateOnly}
        onAdded={invalidateWater}
      />
    </View>
  );
}
