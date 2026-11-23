import { useEffect, useMemo, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, Ellipsis, Trophy } from "lucide-react-native";
import { Modal, Pressable, ScrollView, TextInput, Vibration, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { ApiError } from "@/api/client";
import { getExerciseLastPerformance } from "@/api/exercises";
import {
  createSetLog,
  deleteSetLog,
  deleteWorkoutSession,
  getWorkoutSession,
  updateSetLog,
  updateWorkoutSession,
} from "@/api/workoutSessions";
import { getWorkout } from "@/api/workouts";
import { useLocale } from "@/i18n";
import { formatRecentDateLabel } from "@/lib/locale";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput, sanitizeIntegerInput } from "@/lib/decimal-input";
import { openExercisePicker } from "@/lib/exercise-picker-bridge";
import { getExerciseName } from "@/lib/exercise-name";
import { generateTempId } from "@/lib/temp-id";
import { SET_TECHNIQUE_OPTIONS } from "@/lib/workout-constants";
import { colors } from "@/theme/colors";
import { fontFamily, textStyles } from "@/theme/typography";
import type { Exercise, ExerciseLastPerformance, SetTechnique } from "@/types/exercise";
import type { SetLog, WorkoutSessionDetail } from "@/types/workoutSession";
import type { Workout } from "@/types/workout";

type DropRow = { key: string; dropIndex: number; weight: string; reps: string; setLogId: string | null };

type SessionSetRow = {
  key: string;
  plannedSetId: string | null;
  setNumber: number;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  targetDurationSec: number | null;
  technique: SetTechnique;
  weight: string;
  reps: string;
  durationSec: string;
  reachedFailure: boolean;
  setLogId: string | null;
  isNewBest: boolean;
  dropRows: DropRow[];
};

type SessionExerciseGroup = { key: string; exercise: Exercise; restSeconds: number | null; sets: SessionSetRow[] };

const DEFAULT_REST_SECONDS = 90;
const REST_ADJUST_STEP_SECONDS = 15;

function toInputValue(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", DECIMAL_SEPARATOR);
}

function newAdHocSet(setNumber: number): SessionSetRow {
  return {
    key: generateTempId(),
    plannedSetId: null,
    setNumber,
    targetRepsMin: null,
    targetRepsMax: null,
    targetDurationSec: null,
    technique: "STANDARD",
    weight: "",
    reps: "",
    durationSec: "",
    reachedFailure: false,
    setLogId: null,
    isNewBest: false,
    dropRows: [],
  };
}

function buildDropRows(exerciseId: string, setNumber: number, logs: SetLog[]): DropRow[] {
  return logs
    .filter((log) => log.exerciseId === exerciseId && log.setNumber === setNumber && log.dropIndex > 0)
    .sort((a, b) => a.dropIndex - b.dropIndex)
    .map((log) => ({
      key: log.id,
      dropIndex: log.dropIndex,
      weight: log.weight != null ? toInputValue(log.weight) : "",
      reps: log.reps != null ? String(log.reps) : "",
      setLogId: log.id,
    }));
}

function buildGroupsFromTemplate(workoutExercises: Workout["exercises"], existingLogs: SetLog[]): SessionExerciseGroup[] {
  return workoutExercises.map((we) => ({
    key: we.id,
    exercise: we.exercise,
    restSeconds: we.restSeconds,
    sets: [...we.sets]
      .sort((a, b) => a.setNumber - b.setNumber)
      .map((plannedSet) => {
        const existing = existingLogs.find((log) => log.plannedSetId === plannedSet.id && log.dropIndex === 0);
        return {
          key: plannedSet.id,
          plannedSetId: plannedSet.id,
          setNumber: plannedSet.setNumber,
          targetRepsMin: plannedSet.targetRepsMin,
          targetRepsMax: plannedSet.targetRepsMax,
          targetDurationSec: plannedSet.targetDurationSec,
          technique: plannedSet.technique,
          weight: existing?.weight != null ? toInputValue(existing.weight) : "",
          reps: existing?.reps != null ? String(existing.reps) : "",
          durationSec: existing?.durationSec != null ? String(existing.durationSec) : "",
          reachedFailure: existing?.reachedFailure ?? false,
          setLogId: existing?.id ?? null,
          isNewBest: false,
          dropRows: buildDropRows(we.exercise.id, plannedSet.setNumber, existingLogs),
        };
      }),
  }));
}

function formatElapsed(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

function setLabel(row: SessionSetRow): string {
  if (row.technique === "WARMUP") return "A";
  return String(row.setNumber);
}

export default function WorkoutSessionScreen() {
  const { id: sessionId } = useLocalSearchParams<{ id: string }>();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();

  const sessionQuery = useQuery({ queryKey: ["workout-session", sessionId], queryFn: () => getWorkoutSession(sessionId) });
  const session = sessionQuery.data;

  const workoutQuery = useQuery({
    queryKey: ["workout", session?.workoutId],
    queryFn: () => getWorkout(session!.workoutId!),
    enabled: !!session?.workoutId,
  });

  if (sessionQuery.isLoading || (session?.workoutId && workoutQuery.isLoading)) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText variant="bodySm" color="mutedForeground">
          {t("common.loading")}
        </AppText>
      </View>
    );
  }

  if (sessionQuery.error || !session) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert" style={{ textAlign: "center" }}>
          {sessionQuery.error instanceof ApiError ? sessionQuery.error.message : t("activities.session.loadError")}
        </AppText>
      </View>
    );
  }

  return (
    <SessionExperience
      key={session.id}
      sessionId={sessionId}
      session={session}
      workout={workoutQuery.data ?? null}
      insetsBottom={insets.bottom}
      insetsTop={insets.top}
    />
  );
}

function SessionExperience({
  sessionId,
  session,
  workout,
  insetsBottom,
  insetsTop,
}: {
  sessionId: string;
  session: WorkoutSessionDetail;
  workout: Workout | null;
  insetsBottom: number;
  insetsTop: number;
}) {
  const queryClient = useQueryClient();
  const { locale, t } = useLocale();

  const [groups, setGroups] = useState<SessionExerciseGroup[]>(() =>
    workout ? buildGroupsFromTemplate(workout.exercises, session.setLogs) : [],
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finished, setFinished] = useState<{ durationMin: number } | null>(null);
  const [cancelSheetOpen, setCancelSheetOpen] = useState(false);
  const [finishSheetOpen, setFinishSheetOpen] = useState(false);
  const [techniqueTarget, setTechniqueTarget] = useState<{ groupKey: string; setKey: string } | null>(null);
  const [recordToast, setRecordToast] = useState<string | null>(null);
  const [restTimer, setRestTimer] = useState<{
    groupKey: string;
    exerciseName: string;
    startedAt: number;
    totalSeconds: number;
  } | null>(null);
  const [restRemainingSeconds, setRestRemainingSeconds] = useState(0);
  const restVibratedRef = useRef(false);
  const prefilledWeightKeys = useRef(new Set<string>());

  useEffect(() => {
    const startTime = new Date(session.createdAt).getTime();
    const tick = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [session.createdAt]);

  useEffect(() => {
    restVibratedRef.current = false;
    const tick = () => {
      if (!restTimer) {
        setRestRemainingSeconds(0);
        return;
      }
      const elapsed = Math.floor((Date.now() - restTimer.startedAt) / 1000);
      const remaining = Math.max(0, restTimer.totalSeconds - elapsed);
      setRestRemainingSeconds(remaining);
      if (remaining === 0 && !restVibratedRef.current) {
        restVibratedRef.current = true;
        Vibration.vibrate(500);
      }
    };
    tick();
    if (!restTimer) return;
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [restTimer]);

  function startRestTimer(groupKey: string, exerciseName: string, seconds: number) {
    // eslint-disable-next-line react-hooks/purity
    setRestTimer({ groupKey, exerciseName, startedAt: Date.now(), totalSeconds: seconds });
  }

  function adjustRestTimer(deltaSeconds: number) {
    setRestTimer((current) => (current ? { ...current, totalSeconds: Math.max(0, current.totalSeconds + deltaSeconds) } : current));
  }

  function dismissRestTimer() {
    setRestTimer(null);
  }

  const exerciseIds = useMemo(() => [...new Set(groups.map((group) => group.exercise.id))], [groups]);
  const lastPerformanceQueries = useQueries({
    queries: exerciseIds.map((exerciseId) => ({
      queryKey: ["exercise-last-performance", exerciseId, sessionId],
      queryFn: () => getExerciseLastPerformance(exerciseId, sessionId),
    })),
  });
  const lastPerformanceByExerciseId = useMemo(() => {
    const map = new Map<string, ExerciseLastPerformance | null>();
    exerciseIds.forEach((exerciseId, index) => {
      map.set(exerciseId, lastPerformanceQueries[index]?.data ?? null);
    });
    return map;
  }, [exerciseIds, lastPerformanceQueries]);

  useEffect(() => {
    setGroups((list) => {
      let changed = false;
      const next = list.map((group) => {
        const lastPerformance = lastPerformanceByExerciseId.get(group.exercise.id);
        if (!lastPerformance || lastPerformance.measurementType !== "REPS_WEIGHT") return group;
        let groupChanged = false;
        const nextSets = group.sets.map((row) => {
          if (row.technique === "WARMUP" || row.weight !== "" || row.setLogId != null || prefilledWeightKeys.current.has(row.key)) {
            return row;
          }
          prefilledWeightKeys.current.add(row.key);
          groupChanged = true;
          return { ...row, weight: toInputValue(lastPerformance.weight) };
        });
        if (!groupChanged) return group;
        changed = true;
        return { ...group, sets: nextSets };
      });
      return changed ? next : list;
    });
  }, [lastPerformanceByExerciseId]);

  function invalidateDownstream() {
    void queryClient.invalidateQueries({ queryKey: ["daily-expenditure"] });
    void queryClient.invalidateQueries({ queryKey: ["workout-volume-report"] });
  }

  function clearActiveSessionState() {
    void queryClient.invalidateQueries({ queryKey: ["workout-sessions"] });
    queryClient.setQueryData(["workout-sessions", "active"], null);
  }

  const saveSetMutation = useMutation({
    mutationFn: async ({ groupKey, setKey }: { groupKey: string; setKey: string }) => {
      const group = groups.find((item) => item.key === groupKey)!;
      const row = group.sets.find((item) => item.key === setKey)!;
      const measurementType = group.exercise.measurementType;
      const base = { exerciseId: group.exercise.id, plannedSetId: row.plannedSetId ?? undefined, setNumber: row.setNumber, technique: row.technique };
      const payload =
        measurementType === "DURATION"
          ? { ...base, durationSec: Number(row.durationSec) }
          : { ...base, reps: Number(row.reps), weight: parseDecimalInput(row.weight), reachedFailure: row.reachedFailure };
      const setLog = row.setLogId ? await updateSetLog(sessionId, row.setLogId, payload) : await createSetLog(sessionId, payload);
      return { groupKey, setKey, setLog, exerciseId: group.exercise.id, measurementType, exerciseName: getExerciseName(group.exercise, locale) };
    },
    onSuccess: ({ groupKey, setKey, setLog, exerciseId, measurementType, exerciseName }) => {
      const lastPerformance = lastPerformanceByExerciseId.get(exerciseId);
      let justHitRecord = false;
      setGroups((list) =>
        list.map((group) =>
          group.key !== groupKey
            ? group
            : {
                ...group,
                sets: group.sets.map((row) => {
                  if (row.key !== setKey) return row;
                  let isNewBest = false;
                  if (row.technique !== "WARMUP") {
                    if (measurementType === "DURATION") {
                      isNewBest =
                        lastPerformance?.measurementType === "DURATION" &&
                        setLog.durationSec != null &&
                        setLog.durationSec > lastPerformance.maxDurationSec;
                    } else {
                      isNewBest =
                        lastPerformance?.measurementType === "REPS_WEIGHT" &&
                        setLog.weight != null &&
                        setLog.weight > lastPerformance.maxWeight;
                    }
                  }
                  if (isNewBest) justHitRecord = true;
                  return { ...row, setLogId: setLog.id, isNewBest };
                }),
              },
        ),
      );
      if (justHitRecord) {
        setRecordToast(
          measurementType === "DURATION"
            ? t("activities.session.newRecordDuration", { value: String(setLog.durationSec ?? 0) })
            : t("activities.session.newRecordWeight", { value: String(setLog.weight ?? 0), exercise: exerciseName }),
        );
      }
      invalidateDownstream();
      const savedGroup = groups.find((group) => group.key === groupKey);
      if (savedGroup) {
        startRestTimer(groupKey, getExerciseName(savedGroup.exercise, locale), savedGroup.restSeconds ?? DEFAULT_REST_SECONDS);
      }
    },
  });

  const saveDropMutation = useMutation({
    mutationFn: async ({ groupKey, setKey, dropKey }: { groupKey: string; setKey: string; dropKey: string }) => {
      const group = groups.find((item) => item.key === groupKey)!;
      const row = group.sets.find((item) => item.key === setKey)!;
      const drop = row.dropRows.find((item) => item.key === dropKey)!;
      const payload = {
        exerciseId: group.exercise.id,
        setNumber: row.setNumber,
        dropIndex: drop.dropIndex,
        reps: Number(drop.reps),
        weight: parseDecimalInput(drop.weight),
      };
      const setLog = drop.setLogId ? await updateSetLog(sessionId, drop.setLogId, payload) : await createSetLog(sessionId, payload);
      return { groupKey, setKey, dropKey, setLog };
    },
    onSuccess: ({ groupKey, setKey, dropKey, setLog }) => {
      setGroups((list) =>
        list.map((group) =>
          group.key !== groupKey
            ? group
            : {
                ...group,
                sets: group.sets.map((row) =>
                  row.key !== setKey
                    ? row
                    : { ...row, dropRows: row.dropRows.map((drop) => (drop.key === dropKey ? { ...drop, setLogId: setLog.id } : drop)) },
                ),
              },
        ),
      );
      invalidateDownstream();
    },
  });

  const finishMutation = useMutation({
    mutationFn: (durationMin: number) => updateWorkoutSession(sessionId, { durationMin }),
    onSuccess: (_, durationMin) => {
      invalidateDownstream();
      clearActiveSessionState();
      setFinished({ durationMin });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => deleteWorkoutSession(sessionId),
    onSuccess: () => {
      invalidateDownstream();
      clearActiveSessionState();
      router.push("/exercicios");
    },
  });

  const removeSetMutation = useMutation({
    mutationFn: async ({ groupKey, setKey }: { groupKey: string; setKey: string }) => {
      const group = groups.find((item) => item.key === groupKey)!;
      const row = group.sets.find((item) => item.key === setKey)!;
      if (row.setLogId) await deleteSetLog(sessionId, row.setLogId);
      for (const drop of row.dropRows) {
        if (drop.setLogId) await deleteSetLog(sessionId, drop.setLogId);
      }
      return { groupKey, setKey };
    },
    onSuccess: ({ groupKey, setKey }) => {
      setGroups((list) =>
        list.map((group) => (group.key !== groupKey ? group : { ...group, sets: group.sets.filter((row) => row.key !== setKey) })),
      );
      invalidateDownstream();
      setTechniqueTarget(null);
    },
  });

  function updateRow(groupKey: string, setKey: string, patch: Partial<SessionSetRow>) {
    setGroups((list) =>
      list.map((group) =>
        group.key !== groupKey ? group : { ...group, sets: group.sets.map((row) => (row.key === setKey ? { ...row, ...patch } : row)) },
      ),
    );
  }

  function updateDropRow(groupKey: string, setKey: string, dropKey: string, patch: Partial<DropRow>) {
    setGroups((list) =>
      list.map((group) =>
        group.key !== groupKey
          ? group
          : {
              ...group,
              sets: group.sets.map((row) =>
                row.key !== setKey
                  ? row
                  : { ...row, dropRows: row.dropRows.map((drop) => (drop.key === dropKey ? { ...drop, ...patch } : drop)) },
              ),
            },
      ),
    );
  }

  function addDropRow(groupKey: string, setKey: string) {
    setGroups((list) =>
      list.map((group) =>
        group.key !== groupKey
          ? group
          : {
              ...group,
              sets: group.sets.map((row) =>
                row.key !== setKey
                  ? row
                  : { ...row, dropRows: [...row.dropRows, { key: generateTempId(), dropIndex: row.dropRows.length + 1, weight: "", reps: "", setLogId: null }] },
              ),
            },
      ),
    );
  }

  function addAdHocExercises(selected: Exercise[]) {
    setGroups((list) => [
      ...list,
      ...selected.map((exercise) => ({ key: generateTempId(), exercise, restSeconds: null, sets: [newAdHocSet(1)] })),
    ]);
  }

  function addAdHocSet(groupKey: string) {
    setGroups((list) =>
      list.map((group) => {
        if (group.key !== groupKey) return group;
        const previousSet = group.sets[group.sets.length - 1];
        const carriedOver =
          group.exercise.measurementType === "DURATION" ? { durationSec: previousSet?.durationSec ?? "" } : { weight: previousSet?.weight ?? "" };
        return { ...group, sets: [...group.sets, { ...newAdHocSet(group.sets.length + 1), ...carriedOver }] };
      }),
    );
  }

  const pendingExercises = useMemo(
    () =>
      groups
        .map((group) => ({
          key: group.key,
          name: getExerciseName(group.exercise, locale),
          missing: group.sets.filter((row) => row.setLogId == null).length,
        }))
        .filter((item) => item.missing > 0),
    [groups, locale],
  );

  function handleFinish() {
    const durationMin = Math.max(1, Math.round(elapsedSeconds / 60));
    finishMutation.mutate(durationMin);
  }

  function handleFinishClick() {
    if (pendingExercises.length > 0) setFinishSheetOpen(true);
    else handleFinish();
  }

  const loggedSets = useMemo(
    () => groups.reduce((sum, group) => sum + group.sets.filter((row) => row.setLogId != null).length, 0),
    [groups],
  );
  const volumeKg = useMemo(
    () =>
      groups.reduce(
        (sum, group) =>
          sum +
          group.sets.reduce((setSum, row) => {
            if (row.setLogId == null) return setSum;
            const weight = parseDecimalInput(row.weight) || 0;
            const reps = Number(row.reps) || 0;
            const dropVolume = row.dropRows.reduce(
              (dropSum, drop) => (drop.setLogId ? dropSum + (parseDecimalInput(drop.weight) || 0) * (Number(drop.reps) || 0) : dropSum),
              0,
            );
            return setSum + weight * reps + dropVolume;
          }, 0),
        0,
      ),
    [groups],
  );

  const techniqueGroup = techniqueTarget ? groups.find((group) => group.key === techniqueTarget.groupKey) : null;
  const techniqueRow = techniqueGroup ? techniqueGroup.sets.find((row) => row.key === techniqueTarget!.setKey) : null;

  if (finished) {
    return (
      <View className="flex-1 items-center justify-center gap-6 bg-background px-6">
        <Check size={48} color={colors.primary} />
        <View className="items-center gap-1">
          <AppText variant="headingXl">{t("activities.session.finishedTitle")}</AppText>
          <AppText variant="bodySm" color="mutedForeground" style={{ textAlign: "center" }}>
            {t("activities.session.finishedSummary", {
              duration: String(finished.durationMin),
              count: String(loggedSets),
              volume: String(Math.round(volumeKg)),
            })}
          </AppText>
        </View>
        <Button label={t("activities.session.backToActivities")} onPress={() => router.push("/exercicios")} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insetsTop + 12 }} className="flex-row items-center justify-between px-4 pb-3">
        <View className="size-9" />
        <View className="items-center">
          <AppText variant="caption" color="mutedForeground">
            {session.workout?.name ?? t("activities.hub.emptyWorkoutName")}
          </AppText>
          <AppText variant="numberLg">{formatElapsed(elapsedSeconds)}</AppText>
        </View>
        <Pressable accessibilityLabel={t("activities.session.menuAria")} onPress={() => setMenuOpen(true)} className="size-9 items-center justify-center">
          <Ellipsis size={20} color={colors.foreground} />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 pb-28">
        {groups.map((group) => {
          const lastPerformance = lastPerformanceByExerciseId.get(group.exercise.id);
          return (
            <View key={group.key} className="gap-3 rounded-md bg-card p-3">
              <View className="gap-1">
                <AppText variant="headingMd">{getExerciseName(group.exercise, locale)}</AppText>
                <View className="flex-row flex-wrap items-center gap-2">
                  <View className="rounded-md bg-muted px-2 py-0.5">
                    <AppText variant="caption" color="mutedForeground">
                      {t(`muscleGroup.${group.exercise.primaryMuscleGroup}`)}
                    </AppText>
                  </View>
                  {group.restSeconds != null && (
                    <View className="flex-row items-center gap-1">
                      <Clock size={14} color={colors.mutedForeground} />
                      <AppText variant="caption" color="mutedForeground">
                        {t("activities.session.restBadge", { value: formatElapsed(group.restSeconds) })}
                      </AppText>
                    </View>
                  )}
                </View>
                {!lastPerformance ? (
                  <AppText variant="caption" color="mutedForeground">
                    {t("activities.session.firstTime")}
                  </AppText>
                ) : (
                  <AppText variant="caption" color="mutedForeground">
                    {lastPerformance.measurementType === "DURATION"
                      ? t("activities.session.lastPerformanceDuration", {
                          duration: String(lastPerformance.durationSec),
                          date: formatRecentDateLabel(new Date(lastPerformance.date), locale, t),
                        })
                      : t("activities.session.lastPerformance", {
                          weight: String(lastPerformance.weight),
                          reps: String(lastPerformance.reps),
                          date: formatRecentDateLabel(new Date(lastPerformance.date), locale, t),
                        })}
                    {" · "}
                    {lastPerformance.measurementType === "DURATION"
                      ? t("activities.session.recordDuration", { max: String(lastPerformance.maxDurationSec) })
                      : t("activities.session.record", { max: String(lastPerformance.maxWeight) })}
                  </AppText>
                )}
              </View>

              <View className="gap-2">
                {group.sets.map((row) => {
                  const isPendingThis =
                    saveSetMutation.isPending &&
                    saveSetMutation.variables?.groupKey === group.key &&
                    saveSetMutation.variables?.setKey === row.key;
                  const isDuration = group.exercise.measurementType === "DURATION";
                  const canConfirm = isDuration ? !!row.durationSec : !!row.weight && !!row.reps;
                  return (
                    <View key={row.key} className="gap-1.5">
                      <View className="flex-row items-center gap-2">
                        <Pressable
                          onPress={() => setTechniqueTarget({ groupKey: group.key, setKey: row.key })}
                          className="size-7 shrink-0 items-center justify-center rounded-full bg-muted"
                        >
                          <AppText variant="caption" style={{ fontFamily: fontFamily.semibold }}>
                            {setLabel(row)}
                          </AppText>
                        </Pressable>
                        {isDuration ? (
                          <View className="rounded-md border border-input px-2 py-1">
                            <TextInput
                              keyboardType="number-pad"
                              inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                              placeholder={row.targetDurationSec != null ? String(row.targetDurationSec) : t("activities.session.durationPlaceholder")}
                              placeholderTextColor={colors.mutedForeground}
                              value={row.durationSec}
                              onChangeText={(text) => {
                                const next = sanitizeIntegerInput(text);
                                if (next !== null) updateRow(group.key, row.key, { durationSec: next, setLogId: null, isNewBest: false });
                              }}
                              style={[textStyles.bodyMd, { color: colors.foreground, width: 96 }]}
                            />
                          </View>
                        ) : (
                          <>
                            <View className="rounded-md border border-input px-2 py-1">
                              <TextInput
                                keyboardType="decimal-pad"
                                inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                placeholder={t("activities.session.weightPlaceholder")}
                                placeholderTextColor={colors.mutedForeground}
                                value={row.weight}
                                onChangeText={(text) => {
                                  const next = sanitizeDecimalInput(text);
                                  if (next !== null) updateRow(group.key, row.key, { weight: next, setLogId: null, isNewBest: false });
                                }}
                                style={[textStyles.bodyMd, { color: colors.foreground, width: 76 }]}
                              />
                            </View>
                            <View className="rounded-md border border-input px-2 py-1">
                              <TextInput
                                keyboardType="number-pad"
                                inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                placeholder={
                                  row.targetRepsMin != null || row.targetRepsMax != null
                                    ? `${row.targetRepsMin ?? "?"}-${row.targetRepsMax ?? "?"}`
                                    : t("activities.session.repsPlaceholder")
                                }
                                placeholderTextColor={colors.mutedForeground}
                                value={row.reps}
                                onChangeText={(text) => {
                                  const next = sanitizeIntegerInput(text);
                                  if (next !== null) updateRow(group.key, row.key, { reps: next, setLogId: null, isNewBest: false });
                                }}
                                style={[textStyles.bodyMd, { color: colors.foreground, width: 60 }]}
                              />
                            </View>
                          </>
                        )}
                        {!isDuration && row.weight !== "" && row.reps !== "" && (
                          <AppText variant="caption" color="mutedForeground">
                            {t("activities.session.setVolume", {
                              value: String(Math.round((parseDecimalInput(row.weight) || 0) * (Number(row.reps) || 0))),
                            })}
                          </AppText>
                        )}
                        <Pressable
                          accessibilityLabel={t("activities.session.confirmAria")}
                          disabled={!canConfirm || isPendingThis}
                          onPress={() => saveSetMutation.mutate({ groupKey: group.key, setKey: row.key })}
                          className="ml-auto size-8 shrink-0 items-center justify-center rounded-full"
                          style={
                            row.setLogId
                              ? { backgroundColor: colors.workouts }
                              : { borderWidth: 1, borderColor: colors.foreground, opacity: canConfirm ? 1 : 0.3 }
                          }
                        >
                          <Check size={16} color={row.setLogId ? colors.background : colors.foreground} />
                        </Pressable>
                      </View>

                      {row.technique === "DROP_SET" &&
                        row.dropRows.map((drop) => {
                          const dropPending = saveDropMutation.isPending && saveDropMutation.variables?.dropKey === drop.key;
                          return (
                            <View key={drop.key} className="flex-row items-center gap-2" style={{ paddingLeft: 36 }}>
                              <AppText variant="caption" color="mutedForeground">
                                {t("activities.session.dropLabel", { number: String(drop.dropIndex) })}
                              </AppText>
                              <View className="rounded-md border border-input px-2 py-1">
                                <TextInput
                                  keyboardType="decimal-pad"
                                  inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                  placeholder={t("activities.session.weightPlaceholder")}
                                  placeholderTextColor={colors.mutedForeground}
                                  value={drop.weight}
                                  onChangeText={(text) => {
                                    const next = sanitizeDecimalInput(text);
                                    if (next !== null) updateDropRow(group.key, row.key, drop.key, { weight: next, setLogId: null });
                                  }}
                                  style={[textStyles.bodyMd, { color: colors.foreground, width: 76 }]}
                                />
                              </View>
                              <View className="rounded-md border border-input px-2 py-1">
                                <TextInput
                                  keyboardType="number-pad"
                                  inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                  placeholder={t("activities.session.repsPlaceholder")}
                                  placeholderTextColor={colors.mutedForeground}
                                  value={drop.reps}
                                  onChangeText={(text) => {
                                    const next = sanitizeIntegerInput(text);
                                    if (next !== null) updateDropRow(group.key, row.key, drop.key, { reps: next, setLogId: null });
                                  }}
                                  style={[textStyles.bodyMd, { color: colors.foreground, width: 60 }]}
                                />
                              </View>
                              <Pressable
                                accessibilityLabel={t("activities.session.confirmAria")}
                                disabled={!drop.weight || !drop.reps || dropPending}
                                onPress={() => saveDropMutation.mutate({ groupKey: group.key, setKey: row.key, dropKey: drop.key })}
                                className="ml-auto size-7 shrink-0 items-center justify-center rounded-full"
                                style={
                                  drop.setLogId
                                    ? { backgroundColor: colors.workouts }
                                    : { borderWidth: 1, borderColor: colors.foreground, opacity: drop.weight && drop.reps ? 1 : 0.3 }
                                }
                              >
                                <Check size={14} color={drop.setLogId ? colors.background : colors.foreground} />
                              </Pressable>
                            </View>
                          );
                        })}

                      {row.isNewBest && (
                        <View className="flex-row items-center gap-1" style={{ paddingLeft: 36 }}>
                          <Trophy size={14} color={colors.primary} />
                          <AppText variant="caption" color="primary">
                            {group.exercise.measurementType === "DURATION" ? t("activities.session.newBestDuration") : t("activities.session.newBest")}
                          </AppText>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              <View className="flex-row items-center justify-between">
                <Button label={t("activities.session.addSet")} variant="ghost" size="sm" onPress={() => addAdHocSet(group.key)} />
                {group.restSeconds == null && (
                  <Pressable onPress={() => startRestTimer(group.key, getExerciseName(group.exercise, locale), DEFAULT_REST_SECONDS)}>
                    <AppText variant="caption" color="mutedForeground" style={{ textDecorationLine: "underline" }}>
                      {t("activities.session.startRestDefault")}
                    </AppText>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}

        <Button
          label={t("activities.session.addExercise")}
          variant="secondary"
          onPress={() => openExercisePicker(groups.map((group) => group.exercise.id), addAdHocExercises)}
        />

        {finishMutation.error && (
          <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
            {finishMutation.error instanceof ApiError ? finishMutation.error.message : t("activities.session.finishError")}
          </AppText>
        )}
      </ScrollView>

      {restTimer && (
        <Modal visible transparent animationType="fade" onRequestClose={dismissRestTimer}>
          <Pressable className="flex-1 items-center justify-center bg-black/50 px-6" onPress={dismissRestTimer}>
            <Pressable onPress={() => {}} className="w-full items-center gap-6 rounded-md bg-card px-4 py-6">
              <View className="items-center gap-1">
                <AppText variant="headingMd">{t("activities.session.restSheetTitle")}</AppText>
                <AppText variant="caption" color="mutedForeground">
                  {restTimer.exerciseName}
                </AppText>
              </View>
              <AppText variant="numberXl">{formatElapsed(restRemainingSeconds)}</AppText>
              {restRemainingSeconds === 0 && (
                <AppText variant="bodySm" color="primary" style={{ fontFamily: fontFamily.semibold }}>
                  {t("activities.session.restDone")}
                </AppText>
              )}
              <View className="flex-row items-center justify-center gap-8">
                <Button
                  label={t("activities.session.restSubtractLabel")}
                  variant="secondary"
                  disabled={restRemainingSeconds === 0}
                  onPress={() => adjustRestTimer(-REST_ADJUST_STEP_SECONDS)}
                />
                <Button
                  label={t("activities.session.restAddLabel")}
                  variant="secondary"
                  disabled={restRemainingSeconds === 0}
                  onPress={() => adjustRestTimer(REST_ADJUST_STEP_SECONDS)}
                />
              </View>
              <Button label={t("common.close")} variant="ghost" onPress={dismissRestTimer} />
            </Pressable>
          </Pressable>
        </Modal>
      )}

      <View style={{ paddingBottom: insetsBottom + 24 }} className="bg-background px-4 pt-2">
        <Button
          label={finishMutation.isPending ? t("activities.session.finishing") : t("activities.session.finishButton")}
          disabled={finishMutation.isPending}
          onPress={handleFinishClick}
        />
      </View>

      {recordToast && (
        <View style={{ bottom: insetsBottom + 90 }} className="absolute inset-x-4 flex-row items-center gap-1.5 rounded-md bg-foreground px-3 py-2.5">
          <Trophy size={16} color={colors.background} />
          <AppText variant="bodySm" color="background" className="flex-1">
            {recordToast}
          </AppText>
        </View>
      )}

      <BottomSheet open={menuOpen} onOpenChange={setMenuOpen}>
        <Pressable
          onPress={() => {
            setMenuOpen(false);
            setCancelSheetOpen(true);
          }}
        >
          <AppText variant="bodyMd" color="destructive" style={{ fontFamily: fontFamily.semibold }}>
            {t("activities.session.cancelLink")}
          </AppText>
        </Pressable>
      </BottomSheet>

      {techniqueGroup && techniqueRow && (
        <BottomSheet open onOpenChange={(next) => !next && setTechniqueTarget(null)}>
          <AppText variant="headingMd">{t("activities.session.techniqueSheetTitle")}</AppText>
          <View className="flex-row flex-wrap gap-2">
            {SET_TECHNIQUE_OPTIONS.map((option) => {
              const active = option.value === techniqueRow.technique;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => updateRow(techniqueGroup.key, techniqueRow.key, { technique: option.value })}
                  className="rounded-full px-3 py-2"
                  style={{ backgroundColor: active ? colors.primary : "transparent", borderWidth: active ? 0 : 1, borderColor: colors.border }}
                >
                  <AppText variant="bodySm" style={{ color: active ? colors.primaryForeground : colors.foreground, fontFamily: fontFamily.semibold }}>
                    {t(`setTechnique.${option.value}`)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          {techniqueGroup.exercise.measurementType === "REPS_WEIGHT" && (
            <Pressable
              onPress={() => updateRow(techniqueGroup.key, techniqueRow.key, { reachedFailure: !techniqueRow.reachedFailure })}
              className="flex-row items-center gap-2"
            >
              <View
                className="size-5 items-center justify-center rounded-full"
                style={{
                  backgroundColor: techniqueRow.reachedFailure ? colors.primary : "transparent",
                  borderWidth: techniqueRow.reachedFailure ? 0 : 1,
                  borderColor: colors.border,
                }}
              >
                {techniqueRow.reachedFailure && <Check size={12} color={colors.primaryForeground} />}
              </View>
              <AppText variant="bodySm">{t("activities.session.failureLabel")}</AppText>
            </Pressable>
          )}

          <AppText variant="caption" color="mutedForeground">
            {t("activities.session.warmupNote")}
          </AppText>

          {techniqueRow.technique === "DROP_SET" && (
            <Button
              label={t("activities.session.addDrop")}
              variant="ghost"
              size="sm"
              className="self-start"
              onPress={() => addDropRow(techniqueGroup.key, techniqueRow.key)}
            />
          )}

          <Button
            label={t("activities.session.removeSet")}
            variant="destructive"
            disabled={removeSetMutation.isPending}
            onPress={() => removeSetMutation.mutate({ groupKey: techniqueGroup.key, setKey: techniqueRow.key })}
          />
        </BottomSheet>
      )}

      <BottomSheet open={finishSheetOpen} onOpenChange={setFinishSheetOpen}>
        <AppText variant="headingMd">{t("activities.session.finishIncompleteTitle")}</AppText>
        <View className="gap-1">
          {pendingExercises.map((item) => (
            <AppText key={item.key} variant="bodySm">
              {item.name} · {item.missing} {t("activities.session.setsUnit")}
            </AppText>
          ))}
        </View>
        <AppText variant="caption" color="mutedForeground">
          {t("activities.session.finishIncompleteNote")}
        </AppText>
        <Button label={t("activities.session.continueWorkout")} onPress={() => setFinishSheetOpen(false)} />
        <Button
          label={t("activities.session.finishAnyway")}
          variant="ghost"
          onPress={() => {
            setFinishSheetOpen(false);
            handleFinish();
          }}
        />
      </BottomSheet>

      <BottomSheet open={cancelSheetOpen} onOpenChange={setCancelSheetOpen}>
        <AppText variant="headingMd">{t("activities.session.cancelDialogTitle")}</AppText>
        <AppText variant="caption" color="mutedForeground">
          {t("activities.session.cancelDialogDescription")}
        </AppText>
        <Button
          label={cancelMutation.isPending ? t("activities.session.cancelling") : t("activities.session.cancelLink")}
          variant="destructive"
          disabled={cancelMutation.isPending}
          onPress={() => cancelMutation.mutate()}
        />
        <Button label={t("activities.session.continueWorkout")} variant="ghost" onPress={() => setCancelSheetOpen(false)} />
      </BottomSheet>
    </View>
  );
}
