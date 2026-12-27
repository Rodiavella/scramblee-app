import { useCallback, useState } from "react";
import { router } from "expo-router";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePreference } from "@/api/users";
import { ME_QUERY_KEY, useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { AddWaterDialog } from "@/components/dashboard/AddWaterDialog";
import { CalorieRedistributionCard } from "@/components/dashboard/CalorieRedistributionCard";
import { CheckInDayModal } from "@/components/dashboard/CheckInDayModal";
import { CheckInDueCard } from "@/components/dashboard/CheckInDueCard";
import { DayMetricsCard } from "@/components/dashboard/DayMetricsCard";
import { SetStepsDialog } from "@/components/dashboard/SetStepsDialog";
import { DashboardSkeleton } from "@/components/skeletons/DashboardSkeleton";
import { GoalTrendCard } from "@/components/dashboard/GoalTrendCard";
import { MacrosRingCard } from "@/components/dashboard/MacrosRingCard";
import { RemainingCaloriesCard } from "@/components/dashboard/RemainingCaloriesCard";
import { WeeklyWorkoutsCard } from "@/components/dashboard/WeeklyWorkoutsCard";
import { WeightEvolutionCard } from "@/components/dashboard/WeightEvolutionCard";
import { useCheckIns, useUserGoals } from "@/hooks/dashboard/useWeightHistory";
import { buildWeightEvolution } from "@/lib/weight-evolution";
import {
  dailyMetricQueryKey,
  useTodayDailyMetric,
} from "@/hooks/dashboard/useTodayDailyMetric";
import { useActivities } from "@/hooks/dashboard/useActivities";
import {
  useActiveCalorieRedistribution,
  useCalorieRedistributionSuggestion,
} from "@/hooks/dashboard/useCalorieRedistribution";
import { useDaysUntilCheckIn } from "@/hooks/dashboard/useDaysUntilCheckIn";
import { useLatestWeeklyCheckIn } from "@/hooks/dashboard/useLatestWeeklyCheckIn";
import { useTodayFoodLogs } from "@/hooks/dashboard/useTodayFoodLogs";
import { useTodayGoal } from "@/hooks/dashboard/useTodayGoal";
import { useWeeklyBalance } from "@/hooks/dashboard/useWeeklyBalance";
import { useWorkoutSessions } from "@/hooks/dashboard/useWorkoutSessions";
import { useWorkouts } from "@/hooks/dashboard/useWorkouts";
import { useLocale } from "@/i18n";
import { calculateWaterGoalMl } from "@/lib/hydration";
import { dayRange, toDateOnlyString } from "@/lib/date-utils";
import { colors } from "@/theme/colors";
import { nutritionFromLog, sumNutrition } from "@/lib/nutrition";
import { adjustMacrosForNewCalorieGoal } from "@/lib/weekly-check-in";
import { useFloatingTabBarHeight } from "@/components/navigation/FloatingTabBar";

export default function TodayScreen() {
  const tabBarHeight = useFloatingTabBarHeight();
  const { user } = useAuth();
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
  const goalByDateQuery = useTodayGoal(dateOnly, from, to, enabled);
  const dailyMetricQuery = useTodayDailyMetric(dateOnly, enabled);
  const workoutSessionsQuery = useWorkoutSessions(enabled);
  const activitiesQuery = useActivities(enabled);
  const workoutsQuery = useWorkouts(enabled);
  const { daysUntilCheckIn, overdueDays, latestCheckInQuery } = useDaysUntilCheckIn();
  const latestWeeklyCheckInQuery = useLatestWeeklyCheckIn(enabled);
  const weeklyBalanceQuery = useWeeklyBalance(enabled);
  const checkInsQuery = useCheckIns(enabled);
  const userGoalsQuery = useUserGoals(enabled);
  const calorieRedistributionSuggestionQuery = useCalorieRedistributionSuggestion(
    dateOnly,
    enabled,
  );
  const activeCalorieRedistributionQuery = useActiveCalorieRedistribution(dateOnly, enabled);

  const dismissWorkoutsCardMutation = useMutation({
    mutationFn: () => updatePreference({ hideWeeklyWorkoutsCard: true }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }),
  });

  const dayGoal = goalByDateQuery.data;
  const dayTotals = sumNutrition((foodLogsQuery.data ?? []).map(nutritionFromLog));
  const nutritionLoading = foodLogsQuery.isLoading || goalByDateQuery.isLoading;
  const activeRedistribution = activeCalorieRedistributionQuery.data;
  const effectiveCalorieGoal =
    dayGoal != null
      ? dayGoal.calorieGoal + (activeRedistribution?.perDayDeltaKcal ?? 0)
      : undefined;
  const effectiveMacroGoals =
    dayGoal != null && effectiveCalorieGoal != null
      ? adjustMacrosForNewCalorieGoal(
          {
            calorieGoal: dayGoal.calorieGoal,
            proteinGoal: dayGoal.proteinGoal,
            carbGoal: dayGoal.carbGoal,
            fatGoal: dayGoal.fatGoal,
          },
          effectiveCalorieGoal,
        )
      : null;

  const effectiveTdee =
    latestWeeklyCheckInQuery.data?.getUpdatedKcal ?? dayGoal?.tdeeAtStart ?? null;
  const weightEvolution =
    checkInsQuery.data && userGoalsQuery.data
      ? buildWeightEvolution(
          checkInsQuery.data,
          userGoalsQuery.data,
          today,
          daysUntilCheckIn,
          latestWeeklyCheckInQuery.data?.paceKgPerWeek ?? null,
        )
      : null;
  const checkInBannerDismissedToday =
    user?.preference?.checkInBannerDismissedDate === dateOnly;
  const isCheckInDue = daysUntilCheckIn === 0 || overdueDays != null;
  const showCheckInModal = isCheckInDue && !checkInBannerDismissedToday;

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
      activitiesQuery.refetch(),
      workoutsQuery.refetch(),
      latestCheckInQuery.refetch(),
      latestWeeklyCheckInQuery.refetch(),
      weeklyBalanceQuery.refetch(),
      checkInsQuery.refetch(),
      userGoalsQuery.refetch(),
      calorieRedistributionSuggestionQuery.refetch(),
      activeCalorieRedistributionQuery.refetch(),
    ]).finally(() => setRefreshing(false));
  }, [
    queryClient,
    foodLogsQuery,
    goalByDateQuery,
    dailyMetricQuery,
    workoutSessionsQuery,
    activitiesQuery,
    workoutsQuery,
    latestCheckInQuery,
    latestWeeklyCheckInQuery,
    weeklyBalanceQuery,
    checkInsQuery,
    userGoalsQuery,
    calorieRedistributionSuggestionQuery,
    activeCalorieRedistributionQuery,
  ]);

  return (
    <View className="flex-1 bg-background">
      <View className="gap-1 px-4 pb-2" style={{ paddingTop: insets.top + 12 }}>
        <AppText variant="headingLg">
          {t("dashboard.greeting", { name: user?.firstName ?? "" })}
        </AppText>
        <AppText variant="bodySm" color="mutedForeground">
          {t("dashboard.subtitle")}
        </AppText>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-4"
        contentContainerStyle={{ paddingBottom: tabBarHeight + 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.mutedForeground}
          />
        }
      >
        {nutritionLoading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {isCheckInDue && dayGoal?.goal != null && (
              <CheckInDueCard overdueDays={overdueDays} />
            )}
            <RemainingCaloriesCard
              consumed={dayTotals.calories}
              goal={effectiveCalorieGoal}
              objective={dayGoal?.goal ?? null}
              daysUntilCheckIn={daysUntilCheckIn}
              overdueDays={overdueDays}
              tdee={effectiveTdee}
              basal={user?.basalMetabolicRate ?? null}
            />
            <CalorieRedistributionCard
              date={dateOnly}
              suggestion={calorieRedistributionSuggestionQuery.data}
              active={activeRedistribution}
            />
            <MacrosRingCard
              totals={{
                protein: dayTotals.protein,
                carbs: dayTotals.carbs,
                fat: dayTotals.fat,
              }}
              goals={
                effectiveMacroGoals
                  ? {
                      protein: effectiveMacroGoals.proteinGoal,
                      carbs: effectiveMacroGoals.carbGoal,
                      fat: effectiveMacroGoals.fatGoal,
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
              activities={activitiesQuery.data ?? []}
              planned={workoutsQuery.data?.length ?? null}
              hidden={user?.preference?.hideWeeklyWorkoutsCard ?? false}
              onDismiss={() => dismissWorkoutsCardMutation.mutate()}
            />
            {dayGoal && (
              <GoalTrendCard
                plannedBalance={
                  effectiveTdee != null
                    ? dayGoal.calorieGoal - effectiveTdee
                    : null
                }
                days={weeklyBalanceQuery.data?.days ?? []}
                updatedAt={latestCheckInQuery.data?.date ?? null}
                checkInPaceKgPerWeek={
                  latestWeeklyCheckInQuery.data?.paceKgPerWeek ?? null
                }
                onOpenDay={(date) =>
                  router.push({ pathname: "/diario", params: { day: date } })
                }
              />
            )}
            {weightEvolution && <WeightEvolutionCard evolution={weightEvolution} />}
          </>
        )}
      </ScrollView>

      <CheckInDayModal open={showCheckInModal} overdueDays={overdueDays} />

      <AddWaterDialog
        open={waterDialogOpen}
        onOpenChange={setWaterDialogOpen}
        date={dateOnly}
        onAdded={invalidateDailyMetric}
      />

      {stepsDialogOpen && (
        <SetStepsDialog
          onOpenChange={setStepsDialogOpen}
          date={dateOnly}
          currentSteps={dailyMetricQuery.data?.steps ?? null}
          onSaved={invalidateDailyMetric}
        />
      )}
    </View>
  );
}
