import { useEffect, useState } from "react";
import { router } from "expo-router";
import {
  Activity as ActivityIcon,
  ChartBar,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Pencil,
  Play,
  Trash2,
} from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { RegisterActivityModal } from "@/components/activities/RegisterActivityModal";
import { ListRowsSkeleton } from "@/components/skeletons/ListRowsSkeleton";
import { SetStepsDialog } from "@/components/dashboard/SetStepsDialog";
import { StepsPermissionNotice } from "@/components/dashboard/StepsPermissionNotice";
import { ApiError } from "@/api/client";
import { deleteActivity, getActivities } from "@/api/activities";
import { getDailyMetricByDate } from "@/api/dailyMetrics";
import {
  createWorkoutSession,
  deleteWorkoutSession,
  getActiveWorkoutSession,
  getWorkoutSessions,
} from "@/api/workoutSessions";
import { deleteWorkout, getWorkouts } from "@/api/workouts";
import { useSteps } from "@/steps/StepsProvider";
import { useLocale } from "@/i18n";
import { addDays, isSameDay, toDateOnlyString } from "@/lib/date-utils";
import { formatDayLabel, formatDiaryHeaderDate } from "@/lib/locale";
import { invalidateWorkoutQueries, invalidateWorkoutSessionQueries } from "@/lib/workout-query-keys";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Activity } from "@/types/activity";
import type { MuscleGroup } from "@/types/exercise";
import type { Workout } from "@/types/workout";
import type { WorkoutSessionSummary } from "@/types/workoutSession";
import { useFloatingTabBarHeight } from "@/components/navigation/FloatingTabBar";

type DayItem =
  | { kind: "activity"; data: Activity }
  | { kind: "session"; data: WorkoutSessionSummary };

export default function ActivitiesHubScreen() {
  const tabBarHeight = useFloatingTabBarHeight();
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [day, setDay] = useState(() => new Date());
  const [registerSheetOpen, setRegisterSheetOpen] = useState(false);
  const [stepsDialogOpen, setStepsDialogOpen] = useState(false);
  const [concurrencySheetOpen, setConcurrencySheetOpen] = useState(false);
  const [pendingWorkoutId, setPendingWorkoutId] = useState<string | undefined>();
  const [startError, setStartError] = useState<string | null>(null);
  const [deleteWorkoutTarget, setDeleteWorkoutTarget] = useState<Workout | null>(null);

  const now = new Date();
  const isToday = isSameDay(day, now);
  const createdAt = user ? new Date(user.createdAt) : null;
  const canGoPrev = !createdAt || !isSameDay(day, createdAt);
  const canGoNext = !isToday;
  const dateOnly = toDateOnlyString(day);

  function changeDay(delta: number) {
    setDay((current) => addDays(current, delta));
  }

  const activeSessionQuery = useQuery({
    queryKey: ["workout-sessions", "active"],
    queryFn: getActiveWorkoutSession,
  });
  const activeSession = activeSessionQuery.data ?? null;

  const [activeSessionMinutes, setActiveSessionMinutes] = useState(0);
  useEffect(() => {
    if (!activeSession) return;
    const startTime = new Date(activeSession.createdAt).getTime();
    const tick = () => setActiveSessionMinutes(Math.max(0, Math.floor((Date.now() - startTime) / 60000)));
    tick();
    const interval = setInterval(tick, 15000);
    return () => clearInterval(interval);
  }, [activeSession]);

  const workoutsQuery = useQuery({ queryKey: ["workouts"], queryFn: getWorkouts });
  const activitiesQuery = useQuery({ queryKey: ["activities"], queryFn: getActivities });
  const workoutSessionsQuery = useQuery({ queryKey: ["workout-sessions"], queryFn: getWorkoutSessions });

  const dailyMetricQueryKey = ["daily-metric", dateOnly];
  const dailyMetricQuery = useQuery({
    queryKey: dailyMetricQueryKey,
    queryFn: () => getDailyMetricByDate(dateOnly),
  });
  const steps = useSteps();
  const stepsGoal = user?.preference?.dailyStepsGoal ?? 0;
  const stepsTrackingEnabled = stepsGoal > 0;
  const manualSteps = steps.status === "manual";
  const deviceStepsQuery = useQuery({
    queryKey: ["device-steps", dateOnly],
    queryFn: () => steps.readPastDaySteps(day),
    enabled: !isToday && stepsTrackingEnabled && steps.status === "granted",
  });
  const daySteps = isToday && !manualSteps
    ? steps.todaySteps ?? 0
    : Math.max(deviceStepsQuery.data ?? 0, dailyMetricQuery.data?.steps ?? 0);

  const deleteWorkoutMutation = useMutation({
    mutationFn: deleteWorkout,
    onSuccess: () => invalidateWorkoutQueries(queryClient),
  });

  const deleteActivityMutation = useMutation({
    mutationFn: deleteActivity,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["activities"] }),
  });

  const deleteSessionMutation = useMutation({
    mutationFn: deleteWorkoutSession,
    onSuccess: (_, sessionId) => invalidateWorkoutSessionQueries(queryClient, sessionId),
  });

  const startSessionMutation = useMutation({
    mutationFn: createWorkoutSession,
    onSuccess: (session) => {
      invalidateWorkoutSessionQueries(queryClient);
      router.push({ pathname: "/activities/sessions/[id]", params: { id: session.id } });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setConcurrencySheetOpen(true);
        return;
      }
      setStartError(error instanceof ApiError ? error.message : t("activities.hub.startError"));
    },
  });

  function handleStartSession(workoutId?: string) {
    if (activeSession) {
      setPendingWorkoutId(workoutId);
      setConcurrencySheetOpen(true);
      return;
    }
    startSessionMutation.mutate(workoutId ? { workoutId } : {});
  }

  const dayItems: DayItem[] = [
    ...(activitiesQuery.data ?? [])
      .filter((activity) => activity.date.slice(0, 10) === dateOnly)
      .map((data): DayItem => ({ kind: "activity", data })),
    ...(workoutSessionsQuery.data ?? [])
      .filter((session) => session.date.slice(0, 10) === dateOnly && session.durationMin != null)
      .map((data): DayItem => ({ kind: "session", data })),
  ].sort((a, b) => new Date(b.data.date).getTime() - new Date(a.data.date).getTime());

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4"
        contentContainerStyle={{ paddingBottom: tabBarHeight + 24 }}>
        <View style={{ height: insets.top + 8 }} />
        <AppText variant="headingXl">{t("activities.hub.title")}</AppText>

        <View className="flex-row items-center justify-between gap-2">
          <Pressable
            accessibilityLabel={t("day.previousAria")}
            disabled={!canGoPrev}
            onPress={() => changeDay(-1)}
            className="size-9 items-center justify-center rounded-full"
            style={{ opacity: canGoPrev ? 1 : 0.35 }}
          >
            <ChevronLeft size={20} color={colors.foreground} />
          </Pressable>
          <AppText variant="headingMd">{formatDiaryHeaderDate(day, locale, t)}</AppText>
          <Pressable
            accessibilityLabel={t("day.nextAria")}
            disabled={!canGoNext}
            onPress={() => changeDay(1)}
            className="size-9 items-center justify-center rounded-full"
            style={{ opacity: canGoNext ? 1 : 0.35 }}
          >
            <ChevronRight size={20} color={colors.foreground} />
          </Pressable>
        </View>

        {startError && (
          <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
            {startError}
          </AppText>
        )}

        {activeSession && (
          <Card className="gap-3 border border-primary">
            <View className="flex-row items-center justify-between gap-3">
              <View className="gap-0.5">
                <AppText variant="bodyMd" style={{ fontFamily: fontFamily.bold }}>
                  {t("activities.hub.inProgressTitle")}
                </AppText>
                <AppText variant="caption" color="mutedForeground">
                  {activeSession.workout?.name ?? t("activities.hub.emptyWorkoutName")}
                  {" · "}
                  {t("activities.hub.inProgressMinutes", { minutes: String(activeSessionMinutes) })}
                </AppText>
              </View>
              <Button
                label={t("activities.hub.inProgressContinue")}
                onPress={() =>
                  router.push({ pathname: "/activities/sessions/[id]", params: { id: activeSession.id } })
                }
              />
            </View>
          </Card>
        )}

        {stepsTrackingEnabled && (
          <Card className="gap-2">
            <View className="flex-row items-center justify-between gap-2">
              <AppText variant="caption" color="mutedForeground">
                {t("activities.hub.stepsLabel")}
              </AppText>
              {manualSteps && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setStepsDialogOpen(true)}
                  className="flex-row items-center gap-1.5"
                >
                  <Pencil size={16} color={colors.foreground} />
                  <AppText variant="bodySm" style={{ fontFamily: fontFamily.bold }}>
                    {t("activities.hub.stepsRegister")}
                  </AppText>
                </Pressable>
              )}
            </View>
            {isToday && steps.status !== "granted" && steps.status !== "disabled" && steps.status !== "manual" ? (
              <StepsPermissionNotice status={steps.status} onRequestPermission={steps.requestPermission} />
            ) : (
              <>
                <View className="flex-row items-baseline gap-1">
                  <AppText variant="numberLg">{daySteps.toLocaleString()}</AppText>
                  <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
                    / {stepsGoal.toLocaleString()}
                  </AppText>
                </View>
                <ProgressBar value={daySteps} goal={stepsGoal} indicatorClassName="bg-steps" />
              </>
            )}
          </Card>
        )}

        <View className="flex-row gap-3">
          <Pressable
            disabled={startSessionMutation.isPending}
            onPress={() => handleStartSession(undefined)}
            className="flex-1 gap-1 rounded-md bg-card p-3"
          >
            <Play size={22} color={colors.primary} />
            <AppText variant="headingMd">{t("activities.hub.freeWorkoutTitle")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("activities.hub.freeWorkoutDescription")}
            </AppText>
          </Pressable>

          <Pressable onPress={() => setRegisterSheetOpen(true)} className="flex-1 gap-1 rounded-md bg-card p-3">
            <ActivityIcon size={22} color={colors.primary} />
            <AppText variant="headingMd">{t("activities.hub.logActivityTitle")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("activities.hub.logActivityDescription")}
            </AppText>
          </Pressable>
        </View>

        <Card className="gap-3">
          <View className="flex-row items-center justify-between">
            <AppText variant="headingMd">{t("activities.hub.myWorkoutsTitle")}</AppText>
            <Pressable onPress={() => router.push("/activities/report")} className="flex-row items-center gap-1">
              <ChartBar size={14} color={colors.mutedForeground} />
              <AppText variant="caption" color="mutedForeground">
                {t("activities.hub.weeklyVolumeLink")}
              </AppText>
            </Pressable>
          </View>

          {workoutsQuery.isLoading && <ListRowsSkeleton count={2} />}
          {!workoutsQuery.isLoading && workoutsQuery.data?.length === 0 && (
            <AppText variant="bodySm" color="mutedForeground">
              {t("activities.hub.myWorkoutsEmpty")}
            </AppText>
          )}

          {workoutsQuery.data?.map((workout, index) => {
            const muscleGroups = Array.from(
              new Set(workout.exercises.map((exercise) => exercise.exercise.primaryMuscleGroup)),
            ).slice(0, 3) as MuscleGroup[];
            return (
              <View
                key={workout.id}
                className={["flex-row items-center gap-2", index > 0 ? "border-t border-border pt-3" : ""].join(" ")}
              >
                <View className="min-w-0 flex-1 gap-0.5">
                  <AppText variant="bodyMd" numberOfLines={1} style={{ fontFamily: fontFamily.bold }}>
                    {workout.name}
                    {muscleGroups.length > 0 ? ` · ${muscleGroups.map((group) => t(`muscleGroup.${group}`)).join(", ")}` : ""}
                  </AppText>
                  <AppText variant="caption" color="mutedForeground">
                    {t("activities.hub.exercisesCount", { count: String(workout.exercises.length) })}
                    {" · "}
                    {workout.daysOfWeek.length > 0
                      ? t("activities.hub.perWeek", { count: String(workout.daysOfWeek.length) })
                      : t("activities.hub.noDaysLabel")}
                  </AppText>
                </View>
                <Pressable
                  accessibilityLabel={t("activities.hub.editWorkoutAria")}
                  onPress={() => router.push({ pathname: "/activities/workouts/[id]/edit", params: { id: workout.id } })}
                  className="shrink-0 p-1.5"
                >
                  <Pencil size={16} color={colors.mutedForeground} />
                </Pressable>
                <Pressable
                  accessibilityLabel={t("activities.hub.startWorkoutAria")}
                  disabled={startSessionMutation.isPending}
                  onPress={() => handleStartSession(workout.id)}
                  className="size-9 shrink-0 items-center justify-center rounded-full border border-foreground"
                >
                  <Play size={14} color={colors.foreground} />
                </Pressable>
                <Pressable
                  accessibilityLabel={t("activities.hub.deleteWorkoutAria")}
                  onPress={() => setDeleteWorkoutTarget(workout)}
                  className="shrink-0 p-1.5"
                >
                  <Trash2 size={16} color={colors.mutedForeground} />
                </Pressable>
              </View>
            );
          })}

          <Pressable onPress={() => router.push("/activities/workouts/new")}>
            <AppText variant="label" color="primary" style={{ fontFamily: fontFamily.bold }}>
              {t("activities.hub.createWorkout")}
            </AppText>
          </Pressable>
        </Card>

        <Card className="gap-3">
          <AppText variant="headingMd">{t("activities.hub.todayTitle", { day: formatDayLabel(day, locale, t) })}</AppText>
          {dayItems.length === 0 && (
            <AppText variant="bodySm" color="mutedForeground">
              {t("activities.hub.todayEmpty")}
            </AppText>
          )}
          {dayItems.map((item) =>
            item.kind === "activity" ? (
              <View key={`activity-${item.data.id}`} className="flex-row items-center gap-3">
                <View className="size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                  <ActivityIcon size={16} color={colors.workouts} />
                </View>
                <View className="min-w-0 flex-1">
                  <AppText variant="bodyMd" style={{ fontFamily: fontFamily.bold }}>
                    {t(`activityType.${item.data.type}`)}
                  </AppText>
                  <AppText variant="caption" color="mutedForeground">
                    {item.data.durationMin} min
                    {item.data.distance ? ` · ${item.data.distance} km` : ""}
                    {item.data.floors ? ` · ${item.data.floors} ${t("activities.hub.floorsUnit")}` : ""}
                  </AppText>
                </View>
                {item.data.caloriesBurned != null && (
                  <AppText variant="caption" color="mutedForeground">
                    ≈ {item.data.caloriesBurned} kcal
                  </AppText>
                )}
                <Pressable
                  accessibilityLabel={t("activities.hub.removeActivityAria")}
                  onPress={() => deleteActivityMutation.mutate(item.data.id)}
                  className="shrink-0 p-1"
                >
                  <Trash2 size={16} color={colors.mutedForeground} />
                </Pressable>
              </View>
            ) : (
              <View key={`session-${item.data.id}`} className="flex-row items-center gap-3">
                <View className="size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                  <Dumbbell size={16} color={colors.workouts} />
                </View>
                <View className="min-w-0 flex-1">
                  <AppText variant="bodyMd" style={{ fontFamily: fontFamily.bold }}>
                    {item.data.workout?.name ?? t("activities.hub.emptyWorkoutName")}
                  </AppText>
                  <AppText variant="caption" color="mutedForeground">
                    {item.data.durationMin} min
                  </AppText>
                </View>
                <Pressable
                  accessibilityLabel={t("activities.hub.removeWorkoutAria")}
                  onPress={() => deleteSessionMutation.mutate(item.data.id)}
                  className="shrink-0 p-1"
                >
                  <Trash2 size={16} color={colors.mutedForeground} />
                </Pressable>
              </View>
            ),
          )}
        </Card>
      </ScrollView>

      {stepsDialogOpen && (
        <SetStepsDialog
          onOpenChange={setStepsDialogOpen}
          date={dateOnly}
          currentSteps={dailyMetricQuery.data?.steps ?? null}
          onSaved={() => void queryClient.invalidateQueries({ queryKey: dailyMetricQueryKey })}
        />
      )}

      <RegisterActivityModal
        open={registerSheetOpen}
        day={day}
        onOpenChange={setRegisterSheetOpen}
        onActivityCreated={() => void queryClient.invalidateQueries({ queryKey: ["activities"] })}
      />

      <BottomSheet open={concurrencySheetOpen} onOpenChange={setConcurrencySheetOpen}>
        <AppText variant="headingMd">{t("activities.hub.concurrencyTitle")}</AppText>
        {activeSession && (
          <AppText variant="caption" color="mutedForeground">
            {activeSession.workout?.name ?? t("activities.hub.emptyWorkoutName")}
            {" · "}
            {t("activities.hub.inProgressMinutes", { minutes: String(activeSessionMinutes) })}
          </AppText>
        )}
        <Button
          label={t("activities.hub.concurrencyContinue")}
          onPress={() => {
            setConcurrencySheetOpen(false);
            if (activeSession) {
              router.push({ pathname: "/activities/sessions/[id]", params: { id: activeSession.id } });
            }
          }}
        />
        <Button
          label={t("activities.hub.concurrencyCancelAndStart")}
          variant="ghost"
          disabled={!activeSession || deleteSessionMutation.isPending}
          onPress={() => {
            if (!activeSession) return;
            deleteSessionMutation.mutate(activeSession.id, {
              onSuccess: () => {
                invalidateWorkoutSessionQueries(queryClient, activeSession.id);
                setConcurrencySheetOpen(false);
                startSessionMutation.mutate(pendingWorkoutId ? { workoutId: pendingWorkoutId } : {});
              },
            });
          }}
        />
      </BottomSheet>

      <ConfirmDialog
        open={deleteWorkoutTarget != null}
        onOpenChange={(open) => !open && setDeleteWorkoutTarget(null)}
        title={t("activities.hub.deleteWorkoutDialogTitle")}
        description={t("activities.hub.deleteWorkoutDialogDescription", {
          name: deleteWorkoutTarget?.name ?? "",
        })}
        confirmLabel={t("common.delete")}
        onConfirm={() => {
          if (deleteWorkoutTarget) deleteWorkoutMutation.mutate(deleteWorkoutTarget.id);
        }}
      />
    </View>
  );
}
