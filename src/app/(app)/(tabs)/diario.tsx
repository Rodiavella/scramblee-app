import { type ComponentRef, useMemo, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ChevronDown, ChevronLeft, ChevronRight, Droplet, Moon } from "lucide-react-native";
import { Pressable, View } from "react-native";
import Animated, {
  runOnJS,
  scrollTo,
  useAnimatedRef,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card } from "@/components/ui/Card";
import { MacroDot } from "@/components/ui/MacroDot";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Toast } from "@/components/ui/Toast";
import { AddWaterDialog } from "@/components/dashboard/AddWaterDialog";
import { FoodLogPortionSheet } from "@/components/food-diary/FoodLogPortionSheet";
import { LogActionMenu } from "@/components/food-diary/LogActionMenu";
import {
  dailyMetricQueryKey,
  useTodayDailyMetric,
} from "@/hooks/dashboard/useTodayDailyMetric";
import { useTodayFoodLogs } from "@/hooks/dashboard/useTodayFoodLogs";
import { useTodayGoal } from "@/hooks/dashboard/useTodayGoal";
import { DragAutoScrollContext } from "@/components/food-diary/DragAutoScrollContext";
import { HourRow } from "@/components/food-diary/HourRow";
import {
  createFoodLog,
  deleteFoodLog,
  reorderFoodLogs,
  updateFoodLog,
  type CreateFoodLogPayload,
} from "@/api/foodLogs";
import {
  invalidateCalorieRedistributionIfYesterday,
  useActiveCalorieRedistribution,
} from "@/hooks/dashboard/useCalorieRedistribution";
import { useLocale } from "@/i18n";
import {
  addDays,
  dateForHour,
  dayRange,
  isSameDay,
  naiveDateTimeHour,
  parseDateOnly,
  toDateOnlyString,
  toNaiveIsoString,
  toUtcEncodedIsoString,
} from "@/lib/date-utils";
import { formatDiaryHeaderDate } from "@/lib/locale";
import { calculateWaterGoalMl, formatLitersValue } from "@/lib/hydration";
import { formatNumber } from "@/lib/format-number";
import type { Macro } from "@/lib/macros";
import { compareFoodLogOrder, nutritionFromLog, sumNutrition } from "@/lib/nutrition";
import { adjustMacrosForNewCalorieGoal } from "@/lib/weekly-check-in";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { FoodLog } from "@/types/foodLog";
import { useFloatingTabBarHeight } from "@/components/navigation/FloatingTabBar";

const VISIBLE_HOURS = Array.from({ length: 18 }, (_, i) => i + 6);
const COLLAPSED_HOURS = Array.from({ length: 6 }, (_, i) => i);
const AUTO_SCROLL_EDGE_PX = 80;
const AUTO_SCROLL_MAX_SPEED_PX = 14;

const MACROS: { key: Macro; indicatorClassName: string }[] = [
  { key: "protein", indicatorClassName: "bg-macro-protein" },
  { key: "carbs", indicatorClassName: "bg-macro-carbs" },
  { key: "fat", indicatorClassName: "bg-macro-fat" },
];

export default function DiaryScreen() {
  const tabBarHeight = useFloatingTabBarHeight();
  const { user } = useAuth();
  const { t, locale } = useLocale();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ day?: string }>();

  const [day, setDay] = useState(() => (params.day ? parseDateOnly(params.day) : new Date()));
  const [waterDialogOpen, setWaterDialogOpen] = useState(false);
  const [showCollapsed, setShowCollapsed] = useState(false);
  const [editingLog, setEditingLog] = useState<FoodLog | null>(null);
  const [menuLog, setMenuLog] = useState<FoodLog | null>(null);
  const [hoverTarget, setHoverTarget] = useState<{ hour: number; index: number } | null>(null);
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(null);
  const [lastDayParam, setLastDayParam] = useState(params.day);
  const hourRowRefs = useRef<Map<number, ComponentRef<typeof View> | null>>(new Map());
  const hourBoundsRef = useRef<{ hour: number; top: number; bottom: number }[]>([]);
  const logRowRefs = useRef<Map<string, ComponentRef<typeof View> | null>>(new Map());
  const logRowBoundsRef = useRef<Map<string, { top: number; bottom: number }>>(new Map());
  const scrollContainerRef = useRef<ComponentRef<typeof View>>(null);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollOffset(scrollRef);
  const dragScroll = useSharedValue(0);
  const dragScrollStart = useSharedValue(0);
  const fingerY = useSharedValue(0);
  const dragActive = useSharedValue(false);
  const viewportTop = useSharedValue(0);
  const viewportBottom = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const maxScrollAtDragStart = useSharedValue(0);
  const autoScroll = useMemo(
    () => ({ scrollOffset, dragScroll, dragScrollStart, fingerY, dragActive }),
    [scrollOffset, dragScroll, dragScrollStart, fingerY, dragActive],
  );

  if (params.day !== lastDayParam) {
    setLastDayParam(params.day);
    if (params.day) setDay(parseDateOnly(params.day));
  }

  const enabled = !!user;
  const { from, to } = dayRange(day);
  const dateOnly = toDateOnlyString(day);
  const today = new Date();
  const isToday = isSameDay(day, today);

  const logsQuery = useTodayFoodLogs(from, to, enabled);
  const goalByDateQuery = useTodayGoal(dateOnly, from, to, enabled);
  const waterQuery = useTodayDailyMetric(dateOnly, enabled);
  const activeRedistributionQuery = useActiveCalorieRedistribution(dateOnly, enabled);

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
  const activeRedistribution = activeRedistributionQuery.data;
  const calorieGoal =
    (goal?.calorieGoal ?? 0) + (activeRedistribution?.perDayDeltaKcal ?? 0);
  const overGoal = calorieGoal > 0 && dayTotals.calories > calorieGoal;

  const canGoNext = !isToday;
  const canGoPrev = !createdAt || !isSameDay(day, createdAt);

  const logsQueryKey = ["food-logs", from, to];
  const effectiveGoal = goal
    ? adjustMacrosForNewCalorieGoal(
        {
          calorieGoal: goal.calorieGoal,
          proteinGoal: goal.proteinGoal,
          carbGoal: goal.carbGoal,
          fatGoal: goal.fatGoal,
        },
        calorieGoal,
      )
    : null;
  const macroGoals = {
    protein: effectiveGoal?.proteinGoal ?? 0,
    carbs: effectiveGoal?.carbGoal ?? 0,
    fat: effectiveGoal?.fatGoal ?? 0,
  };
  const dayTotalsExcludingEditing = editingLog
    ? sumNutrition(logs.filter((log) => log.id !== editingLog.id).map(nutritionFromLog))
    : dayTotals;

  function changeDay(delta: number) {
    setDay((current) => addDays(current, delta));
  }

  function invalidateWater() {
    void queryClient.invalidateQueries({ queryKey: dailyMetricQueryKey(dateOnly) });
  }

  function invalidateLogs() {
    void queryClient.invalidateQueries({ queryKey: logsQueryKey });
    invalidateCalorieRedistributionIfYesterday(queryClient, day);
  }

  function openHour(hour: number) {
    router.push({ pathname: "/food-diary/log", params: { day: dateOnly, hour: String(hour) } });
  }

  function foodLogRecreatePayload(log: FoodLog): CreateFoodLogPayload {
    return log.portionId != null
      ? {
          foodId: log.foodId,
          date: log.date,
          portionId: log.portionId,
          portionQuantity: log.portionQuantity ?? undefined,
        }
      : { foodId: log.foodId, date: log.date, quantity: log.quantity };
  }

  function registerHourRowRef(hour: number, node: ComponentRef<typeof View> | null) {
    hourRowRefs.current.set(hour, node);
  }

  function registerLogRowRef(logId: string, node: ComponentRef<typeof View> | null) {
    logRowRefs.current.set(logId, node);
  }

  function measureHourRows() {
    const entries = Array.from(hourRowRefs.current.entries());
    const results: { hour: number; top: number; bottom: number }[] = [];
    let remaining = entries.length;
    if (remaining === 0) {
      hourBoundsRef.current = [];
      return;
    }
    entries.forEach(([hour, node]) => {
      if (!node) {
        remaining -= 1;
        if (remaining === 0) hourBoundsRef.current = results;
        return;
      }
      node.measureInWindow((_x: number, y: number, _width: number, height: number) => {
        results.push({ hour, top: y, bottom: y + height });
        remaining -= 1;
        if (remaining === 0) hourBoundsRef.current = results;
      });
    });
  }

  function measureLogRows() {
    const entries = Array.from(logRowRefs.current.entries());
    const results = new Map<string, { top: number; bottom: number }>();
    let remaining = entries.length;
    if (remaining === 0) {
      logRowBoundsRef.current = results;
      return;
    }
    entries.forEach(([logId, node]) => {
      if (!node) {
        remaining -= 1;
        if (remaining === 0) logRowBoundsRef.current = results;
        return;
      }
      node.measureInWindow((_x: number, y: number, _width: number, height: number) => {
        results.set(logId, { top: y, bottom: y + height });
        remaining -= 1;
        if (remaining === 0) logRowBoundsRef.current = results;
      });
    });
  }

  function handleDragStart() {
    measureHourRows();
    measureLogRows();
    scrollContainerRef.current?.measureInWindow((_x: number, y: number, _width: number, height: number) => {
      viewportTop.set(y);
      viewportBottom.set(y + height - tabBarHeight);
      maxScrollAtDragStart.set(Math.max(0, contentHeight.get() - height));
    });
  }

  function handleDragOver(absoluteY: number) {
    setMenuLog(null);
    const targetHour = hourBoundsRef.current.find(
      (bounds) => absoluteY >= bounds.top && absoluteY <= bounds.bottom,
    );
    if (!targetHour) {
      setHoverTarget((current) => (current === null ? current : null));
      return;
    }
    const hourLogs = [...(byHour.get(targetHour.hour) ?? [])].sort(compareFoodLogOrder);
    let insertIndex = hourLogs.length;
    for (let i = 0; i < hourLogs.length; i++) {
      const bounds = logRowBoundsRef.current.get(hourLogs[i].id);
      if (!bounds) continue;
      const midpoint = (bounds.top + bounds.bottom) / 2;
      if (absoluteY < midpoint) {
        insertIndex = i;
        break;
      }
    }
    setHoverTarget((current) => {
      if (current && current.hour === targetHour.hour && current.index === insertIndex) {
        return current;
      }
      return { hour: targetHour.hour, index: insertIndex };
    });
  }

  useFrameCallback(() => {
    if (!dragActive.get()) return;
    const y = fingerY.get();
    const top = viewportTop.get() + AUTO_SCROLL_EDGE_PX;
    const bottom = viewportBottom.get() - AUTO_SCROLL_EDGE_PX;
    let speed = 0;
    if (y < top) speed = -AUTO_SCROLL_MAX_SPEED_PX * Math.min(1, (top - y) / AUTO_SCROLL_EDGE_PX);
    else if (y > bottom) speed = AUTO_SCROLL_MAX_SPEED_PX * Math.min(1, (y - bottom) / AUTO_SCROLL_EDGE_PX);
    if (speed === 0) return;
    const maxOffset = maxScrollAtDragStart.get();
    const current = dragScroll.get();
    const next = Math.min(maxOffset, Math.max(0, current + speed));
    if (next === current) return;
    dragScroll.set(next);
    scrollTo(scrollRef, 0, next, false);
    runOnJS(handleDragOver)(y + next - dragScrollStart.get());
  });

  function handleDragEnd() {
    setHoverTarget(null);
  }

  function handleLongPressLog(log: FoodLog) {
    setMenuLog(log);
  }

  function handleDropLog(log: FoodLog) {
    const target = hoverTarget;
    setHoverTarget(null);
    if (!target) return;

    const sourceHour = naiveDateTimeHour(log.date);
    const hourChanged = target.hour !== sourceHour;

    const targetHourLogsWithSelf = [...(byHour.get(target.hour) ?? [])].sort(
      compareFoodLogOrder,
    );
    const originalIndex = targetHourLogsWithSelf.findIndex((item) => item.id === log.id);
    const adjustedIndex =
      originalIndex !== -1 && target.index > originalIndex
        ? target.index - 1
        : target.index;

    const siblingLogs = targetHourLogsWithSelf.filter((item) => item.id !== log.id);
    const insertIndex = Math.min(adjustedIndex, siblingLogs.length);
    const orderedIds = [
      ...siblingLogs.slice(0, insertIndex).map((item) => item.id),
      log.id,
      ...siblingLogs.slice(insertIndex).map((item) => item.id),
    ];
    const orderById = new Map(orderedIds.map((id, index) => [id, index]));

    const targetDate = dateForHour(day, target.hour);
    const newDate = toNaiveIsoString(targetDate);
    const optimisticDate = toUtcEncodedIsoString(targetDate);

    const previousLogs = queryClient.getQueryData<FoodLog[]>(logsQueryKey);

    queryClient.setQueryData<FoodLog[]>(logsQueryKey, (current) =>
      (current ?? []).map((item) => {
        const newOrder = orderById.get(item.id);
        if (newOrder === undefined) return item;
        return {
          ...item,
          order: newOrder,
          date: item.id === log.id && hourChanged ? optimisticDate : item.date,
        };
      }),
    );

    const requests: Promise<unknown>[] = [reorderFoodLogs(orderedIds)];
    if (hourChanged) {
      requests.push(updateFoodLog(log.id, { date: newDate }));
    }

    void Promise.all(requests)
      .then(invalidateLogs)
      .catch(() => {
        queryClient.setQueryData<FoodLog[]>(logsQueryKey, previousLogs);
      });
  }

  function handleDuplicateLog(log: FoodLog) {
    setMenuLog(null);
    void createFoodLog(foodLogRecreatePayload(log)).then(invalidateLogs);
  }

  function handleDeleteLog(log: FoodLog) {
    setMenuLog(null);
    void deleteFoodLog(log.id).then(() => {
      invalidateLogs();
      setToast({
        message: t("foodLog.removedToast"),
        undo: () => {
          void createFoodLog(foodLogRecreatePayload(log)).then(invalidateLogs);
        },
      });
    });
  }

  const macroValues: Record<Macro, { value: number; goal: number }> = {
    protein: { value: dayTotals.protein, goal: macroGoals.protein },
    carbs: { value: dayTotals.carbs, goal: macroGoals.carbs },
    fat: { value: dayTotals.fat, goal: macroGoals.fat },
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

      <View ref={scrollContainerRef} collapsable={false} className="flex-1">
      <DragAutoScrollContext.Provider value={autoScroll}>
      <Animated.ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: tabBarHeight + 24 }}
        onContentSizeChange={(_width, height) => contentHeight.set(height)}
      >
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
            <View key={hour} collapsable={false} ref={(node) => registerHourRowRef(hour, node)}>
              <HourRow
                hour={hour}
                logs={byHour.get(hour) ?? []}
                isToday={isToday}
                currentHour={today.getHours()}
                onOpen={() => openHour(hour)}
                onEditLog={setEditingLog}
                onLongPressLog={handleLongPressLog}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
                onDropLog={handleDropLog}
                onRegisterLogRowRef={registerLogRowRef}
                dropInsertIndex={hoverTarget?.hour === hour ? hoverTarget.index : null}
              />
            </View>
          ))}

        {VISIBLE_HOURS.map((hour) => (
          <View key={hour} collapsable={false} ref={(node) => registerHourRowRef(hour, node)}>
            <HourRow
              hour={hour}
              logs={byHour.get(hour) ?? []}
              isToday={isToday}
              currentHour={today.getHours()}
              onOpen={() => openHour(hour)}
              onEditLog={setEditingLog}
              onLongPressLog={handleLongPressLog}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onDropLog={handleDropLog}
              onRegisterLogRowRef={registerLogRowRef}
              dropInsertIndex={hoverTarget?.hour === hour ? hoverTarget.index : null}
            />
          </View>
        ))}
      </Animated.ScrollView>
      </DragAutoScrollContext.Provider>
      </View>

      <AddWaterDialog
        open={waterDialogOpen}
        onOpenChange={setWaterDialogOpen}
        date={dateOnly}
        onAdded={invalidateWater}
      />

      <BottomSheet open={editingLog != null} onOpenChange={(open) => !open && setEditingLog(null)}>
        {editingLog && (
          <FoodLogPortionSheet
            key={editingLog.id}
            mode="edit"
            food={editingLog.food}
            log={editingLog}
            calorieGoal={calorieGoal}
            macroGoals={macroGoals}
            dayTotalsExcluding={dayTotalsExcludingEditing}
            onSaved={() => {
              setEditingLog(null);
              invalidateLogs();
            }}
            onRemoved={(log) => {
              setEditingLog(null);
              invalidateLogs();
              setToast({
                message: t("foodLog.removedToast"),
                undo: () => {
                  void createFoodLog(foodLogRecreatePayload(log)).then(invalidateLogs);
                },
              });
            }}
          />
        )}
      </BottomSheet>

      {menuLog && (
        <LogActionMenu
          onDuplicate={() => handleDuplicateLog(menuLog)}
          onRemove={() => handleDeleteLog(menuLog)}
          onDismiss={() => setMenuLog(null)}
          bottomOffset={tabBarHeight + 8}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          actionLabel={t("foodLog.undo")}
          onAction={() => {
            toast.undo();
            setToast(null);
          }}
          onDismiss={() => setToast(null)}
          bottomInset={insets.bottom}
          bottomOffset={tabBarHeight + 8}
        />
      )}
    </View>
  );
}
