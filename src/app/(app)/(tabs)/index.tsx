import { useCallback, useState } from "react";
import { LogOut } from "lucide-react-native";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePreference } from "@/api/users";
import { ME_QUERY_KEY, useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { AddWaterDialog } from "@/components/dashboard/AddWaterDialog";
import { DayMetricsCard } from "@/components/dashboard/DayMetricsCard";
import { GoalTrendCard } from "@/components/dashboard/GoalTrendCard";
import { MacrosRingCard } from "@/components/dashboard/MacrosRingCard";
import { RemainingCaloriesCard } from "@/components/dashboard/RemainingCaloriesCard";
import { SetStepsDialog } from "@/components/dashboard/SetStepsDialog";
import { WeeklyWorkoutsCard } from "@/components/dashboard/WeeklyWorkoutsCard";
import {
  dailyMetricQueryKey,
  useTodayDailyMetric,
} from "@/hooks/dashboard/useTodayDailyMetric";
import { useLatestCheckIn } from "@/hooks/dashboard/useLatestCheckIn";
import { useLatestWeeklyCheckIn } from "@/hooks/dashboard/useLatestWeeklyCheckIn";
import { useTodayFoodLogs } from "@/hooks/dashboard/useTodayFoodLogs";
import { useTodayGoal } from "@/hooks/dashboard/useTodayGoal";
import { useWeeklyBalance } from "@/hooks/dashboard/useWeeklyBalance";
import { useWorkoutSessions } from "@/hooks/dashboard/useWorkoutSessions";
import { useWorkouts } from "@/hooks/dashboard/useWorkouts";
import { useLocale } from "@/i18n";
import { calculateWaterGoalMl } from "@/lib/hydration";
import {
  daysUntilNextCheckIn,
  dayRange,
  MIN_CHECK_IN_INTERVAL_DAYS,
  toDateOnlyString,
} from "@/lib/date-utils";
import { colors } from "@/theme/colors";
import { nutritionFromLog, sumNutrition } from "@/lib/nutrition";

export default function TodayScreen() {
  const { user, logout } = useAuth();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [waterDialogOpen, setWaterDialogOpen] = useState(false);
  const [stepsDialogOpen, setStepsDialogOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date();
  const dateOnly = toDateOnlyString(today);
  const { from, to } = dayRange(today);
  const enabled = !!user;

  const foodLogsQuery = useTodayFoodLogs(from, to, enabled);
  const goalByDateQuery = useTodayGoal(dateOnly, enabled);
  const dailyMetricQuery = useTodayDailyMetric(dateOnly, enabled);
  const workoutSessionsQuery = useWorkoutSessions(enabled);
  const workoutsQuery = useWorkouts(enabled);
  const latestCheckInQuery = useLatestCheckIn(enabled);
  const latestWeeklyCheckInQuery = useLatestWeeklyCheckIn(enabled);
  const weeklyBalanceQuery = useWeeklyBalance(enabled);

  const dismissWorkoutsCardMutation = useMutation({
    mutationFn: () => updatePreference({ hideWeeklyWorkoutsCard: true }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }),
  });

  const dayGoal = goalByDateQuery.data;
  const dayTotals = sumNutrition((foodLogsQuery.data ?? []).map(nutritionFromLog));
  const nutritionLoading = foodLogsQuery.isLoading || goalByDateQuery.isLoading;

  const waterGoalMl =
    user?.preference != null
      ? calculateWaterGoalMl(user.weight, user.preference.waterMlPerKg)
      : null;

  function invalidateDailyMetric() {
    void queryClient.invalidateQueries({ queryKey: dailyMetricQueryKey(dateOnly) });
  }

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
      foodLogsQuery.refetch(),
      goalByDateQuery.refetch(),
      dailyMetricQuery.refetch(),
      workoutSessionsQuery.refetch(),
      workoutsQuery.refetch(),
      latestCheckInQuery.refetch(),
      latestWeeklyCheckInQuery.refetch(),
      weeklyBalanceQuery.refetch(),
    ]).finally(() => setRefreshing(false));
  }, [
    queryClient,
    foodLogsQuery,
    goalByDateQuery,
    dailyMetricQuery,
    workoutSessionsQuery,
    workoutsQuery,
    latestCheckInQuery,
    latestWeeklyCheckInQuery,
    weeklyBalanceQuery,
  ]);

  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-row items-start justify-between px-4 pb-2"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="gap-1">
          <AppText variant="headingLg">
            {t("dashboard.greeting", { name: user?.firstName ?? "" })}
          </AppText>
          <AppText variant="bodySm" color="mutedForeground">
            {t("dashboard.subtitle")}
          </AppText>
        </View>
        {/* Placeholder for the avatar/settings entry point from
            telas-principais-spec.md §1 — there's no Settings screen yet,
            so this is a stand-in that at least lets the account log out. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.logout")}
          onPress={() => void logout()}
          className="rounded-full p-2 active:bg-accent"
        >
          <LogOut size={20} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4 pb-6"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.mutedForeground}
          />
        }
      >
        {nutritionLoading ? (
          <AppText
            variant="bodySm"
            color="mutedForeground"
            style={{ textAlign: "center" }}
          >
            {t("common.loading")}
          </AppText>
        ) : (
          <>
            <RemainingCaloriesCard
              consumed={dayTotals.calories}
              goal={dayGoal?.calorieGoal}
            />
            <MacrosRingCard
              totals={{
                protein: dayTotals.protein,
                carbs: dayTotals.carbs,
                fat: dayTotals.fat,
              }}
              goals={
                dayGoal
                  ? {
                      protein: dayGoal.proteinGoal,
                      carbs: dayGoal.carbGoal,
                      fat: dayGoal.fatGoal,
                    }
                  : null
              }
            />
            {!dayGoal && (
              <AppText
                variant="bodySm"
                color="mutedForeground"
                style={{ textAlign: "center" }}
              >
                {t("dashboard.nutrition.noGoal")}
              </AppText>
            )}
            <DayMetricsCard
              metric={dailyMetricQuery.data}
              waterGoalMl={waterGoalMl}
              stepsGoal={user?.preference?.dailyStepsGoal ?? null}
              onAddWater={() => setWaterDialogOpen(true)}
              onEditSteps={() => setStepsDialogOpen(true)}
            />
            <WeeklyWorkoutsCard
              sessions={workoutSessionsQuery.data ?? []}
              planned={workoutsQuery.data?.length ?? null}
              hidden={user?.preference?.hideWeeklyWorkoutsCard ?? false}
              onDismiss={() => dismissWorkoutsCardMutation.mutate()}
            />
            {dayGoal &&
              (() => {
                const effectiveTdee =
                  latestWeeklyCheckInQuery.data?.getUpdatedKcal ??
                  dayGoal.tdeeAtStart ??
                  null;
                return (
                  <GoalTrendCard
                    goal={dayGoal.goal}
                    daysUntilCheckIn={
                      user?.preference?.checkInWeekday
                        ? daysUntilNextCheckIn(
                            latestCheckInQuery.data &&
                              !latestCheckInQuery.data.onboarding
                              ? new Date(latestCheckInQuery.data.date)
                              : null,
                            user.preference.checkInWeekday,
                            MIN_CHECK_IN_INTERVAL_DAYS,
                          )
                        : null
                    }
                    plannedBalance={
                      effectiveTdee != null
                        ? dayGoal.calorieGoal - effectiveTdee
                        : null
                    }
                    days={weeklyBalanceQuery.data?.days ?? []}
                    tdee={effectiveTdee}
                    basal={user?.basalMetabolicRate ?? null}
                    updatedAt={latestCheckInQuery.data?.date ?? null}
                    checkInPaceKgPerWeek={
                      latestWeeklyCheckInQuery.data?.paceKgPerWeek ?? null
                    }
                  />
                );
              })()}
          </>
        )}
      </ScrollView>

      <AddWaterDialog
        open={waterDialogOpen}
        onOpenChange={setWaterDialogOpen}
        date={dateOnly}
        onAdded={invalidateDailyMetric}
      />

      {stepsDialogOpen && (
        <SetStepsDialog
          open={stepsDialogOpen}
          onOpenChange={setStepsDialogOpen}
          date={dateOnly}
          currentSteps={dailyMetricQuery.data?.steps ?? null}
          onSaved={invalidateDailyMetric}
        />
      )}
    </View>
  );
}
