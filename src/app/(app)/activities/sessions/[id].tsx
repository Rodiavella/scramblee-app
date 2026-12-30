import { useEffect, useMemo, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, Ellipsis, Minus, Plus, Trash2, Trophy, X } from "lucide-react-native";
import { Pressable, ScrollView, Switch, TextInput, Vibration, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { DropdownSelect } from "@/components/ui/DropdownSelect";
import { Button } from "@/components/ui/Button";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { SessionSkeleton } from "@/components/skeletons/SessionSkeleton";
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
import { getWorkout, updateWorkout } from "@/api/workouts";
import type { CreateWorkoutExercisePayload } from "@/api/workouts";
import { useLocale } from "@/i18n";
import { formatRecentDateLabel } from "@/lib/locale";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput, sanitizeIntegerInput } from "@/lib/decimal-input";
import { openExercisePicker } from "@/lib/exercise-picker-bridge";
import { getExerciseName } from "@/lib/exercise-name";
import { cancelRestAlarm, scheduleRestAlarm } from "@/lib/rest-alarm";
import { pickRecordSet, strengthRecordKind, type StrengthRecordKind } from "@/lib/personal-record";
import { generateTempId } from "@/lib/temp-id";
import type { TranslationKey } from "@/i18n/translate";
import { SET_CONTENT_INDENT, SET_NUMBER_SIZE, SET_ROW_GAP, setLabel } from "@/lib/set-row-layout";
import { invalidateWorkoutQueries } from "@/lib/workout-query-keys";
import { SET_TECHNIQUE_OPTIONS } from "@/lib/workout-constants";
import { colors } from "@/theme/colors";
import { fontFamily, textStyles } from "@/theme/typography";
import type { Exercise, ExerciseLastPerformance, SetSide, SetTechnique } from "@/types/exercise";
import type {
  SetLog,
  WorkoutSessionDetail,
  WorkoutSessionLayoutExercise,
  WorkoutSessionLayoutSet,
} from "@/types/workoutSession";
import type { Workout } from "@/types/workout";

type DropRow = { key: string; dropIndex: number; main: SideEntry; left: SideEntry };

type SideEntry = { weight: string; reps: string; durationSec: string; setLogId: string | null; dirty: boolean };

type EntryKey = "main" | "left";

type SetRecordBadge =
  | { kind: StrengthRecordKind; weight: number; reps: number }
  | { kind: "duration"; durationSec: number };

type SessionSetRow = WorkoutSessionLayoutSet & {
  reachedFailure: boolean;
  newRecord: SetRecordBadge | null;
  main: SideEntry;
  left: SideEntry;
  dropRows: DropRow[];
};

type SessionExerciseGroup = {
  key: string;
  exercise: Exercise;
  restSeconds: number | null;
  unilateral: boolean;
  sets: SessionSetRow[];
};

const DEFAULT_REST_SECONDS = 90;
const REST_ADJUST_STEP_SECONDS = 15;

function toInputValue(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", DECIMAL_SEPARATOR);
}

function emptyEntry(): SideEntry {
  return { weight: "", reps: "", durationSec: "", setLogId: null, dirty: false };
}

function entryFromLog(log: SetLog | undefined): SideEntry {
  if (!log) return emptyEntry();
  return {
    weight: log.weight != null ? toInputValue(log.weight) : "",
    reps: log.reps != null ? String(log.reps) : "",
    durationSec: log.durationSec != null ? String(log.durationSec) : "",
    setLogId: log.id,
    dirty: false,
  };
}

function isEntryConfirmed(entry: SideEntry): boolean {
  return entry.setLogId != null && !entry.dirty;
}

function isEntryFilled(entry: SideEntry, isDuration: boolean): boolean {
  return isDuration ? entry.durationSec !== "" : entry.weight !== "" && entry.reps !== "";
}

function entryVolume(entry: SideEntry): number {
  return (parseDecimalInput(entry.weight) || 0) * (Number(entry.reps) || 0);
}

function rowEntries(row: { main: SideEntry; left: SideEntry }, unilateral: boolean): SideEntry[] {
  return unilateral ? [row.main, row.left] : [row.main];
}

function isRowConfirmed(row: { main: SideEntry; left: SideEntry }, unilateral: boolean): boolean {
  return rowEntries(row, unilateral).every(isEntryConfirmed);
}

function hasAnyLog(group: SessionExerciseGroup): boolean {
  return group.sets.some((row) =>
    [row, ...row.dropRows].some((entries) => entries.main.setLogId != null || entries.left.setLogId != null),
  );
}

function sidesFor(unilateral: boolean): { side: SetSide; entryKey: EntryKey }[] {
  return unilateral
    ? [
        { side: "RIGHT", entryKey: "main" },
        { side: "LEFT", entryKey: "left" },
      ]
    : [{ side: "BOTH", entryKey: "main" }];
}

function newLayoutSet(setNumber: number, technique: SetTechnique = "STANDARD"): WorkoutSessionLayoutSet {
  return {
    key: generateTempId(),
    plannedSetId: null,
    setNumber,
    targetRepsMin: null,
    targetRepsMax: null,
    targetRirMin: null,
    targetRirMax: null,
    targetDurationSec: null,
    technique,
  };
}

function recordBadgeText(record: SetRecordBadge, t: (key: TranslationKey, vars?: Record<string, string | number>) => string): string {
  switch (record.kind) {
    case "duration":
      return t("activities.session.newRecordDuration", { duration: String(record.durationSec) });
    case "weight":
      return t("activities.session.newRecordWeight", { weight: toInputValue(record.weight) });
    case "reps":
      return t("activities.session.newRecordReps", { reps: String(record.reps), weight: toInputValue(record.weight) });
    case "estimated":
      return t("activities.session.newRecordEstimated");
  }
}

function nextSetNumber(sets: SessionSetRow[]): number {
  return Math.max(0, ...sets.map((row) => row.setNumber)) + 1;
}

function newAdHocSet(setNumber: number): SessionSetRow {
  return {
    ...newLayoutSet(setNumber),
    reachedFailure: false,
    newRecord: null,
    main: emptyEntry(),
    left: emptyEntry(),
    dropRows: [],
  };
}

function buildDropRows(exerciseId: string, setNumber: number, logs: SetLog[], unilateral: boolean): DropRow[] {
  const dropLogs = logs.filter((log) => log.exerciseId === exerciseId && log.setNumber === setNumber && log.dropIndex > 0);
  const dropIndexes = [...new Set(dropLogs.map((log) => log.dropIndex))].sort((a, b) => a - b);
  return dropIndexes.map((dropIndex) => {
    const logsOfDrop = dropLogs.filter((log) => log.dropIndex === dropIndex);
    return {
      key: generateTempId(),
      dropIndex,
      main: entryFromLog(logsOfDrop.find((log) => log.side === (unilateral ? "RIGHT" : "BOTH"))),
      left: entryFromLog(unilateral ? logsOfDrop.find((log) => log.side === "LEFT") : undefined),
    };
  });
}

function templateLayout(workoutExercises: Workout["exercises"], existingLogs: SetLog[]): WorkoutSessionLayoutExercise[] {
  return [...workoutExercises]
    .sort((a, b) => a.order - b.order)
    .map((we) => {
      const exerciseLogs = existingLogs.filter((log) => log.exerciseId === we.exercise.id);
      return {
        key: we.id,
        exercise: we.exercise,
        restSeconds: we.restSeconds,
        unilateral: exerciseLogs.length > 0 ? exerciseLogs.some((log) => log.side !== "BOTH") : we.unilateral,
        sets: [...we.sets]
          .sort((a, b) => a.setNumber - b.setNumber)
          .map((plannedSet) => ({
            key: plannedSet.id,
            plannedSetId: plannedSet.id,
            setNumber: plannedSet.setNumber,
            targetRepsMin: plannedSet.targetRepsMin,
            targetRepsMax: plannedSet.targetRepsMax,
            targetRirMin: plannedSet.targetRirMin,
            targetRirMax: plannedSet.targetRirMax,
            targetDurationSec: plannedSet.targetDurationSec,
            technique: plannedSet.technique,
          })),
      };
    });
}

function logsOfLayoutSet(exerciseId: string, set: WorkoutSessionLayoutSet, logs: SetLog[]): SetLog[] {
  return logs.filter(
    (log) =>
      log.dropIndex === 0 &&
      (set.plannedSetId
        ? log.plannedSetId === set.plannedSetId
        : log.exerciseId === exerciseId && log.plannedSetId == null && log.setNumber === set.setNumber),
  );
}

function rowFromLogs(
  exerciseId: string,
  set: WorkoutSessionLayoutSet,
  setLogs: SetLog[],
  allLogs: SetLog[],
  unilateral: boolean,
): SessionSetRow {
  const main = setLogs.find((log) => log.side === (unilateral ? "RIGHT" : "BOTH"));
  const left = unilateral ? setLogs.find((log) => log.side === "LEFT") : undefined;
  return {
    ...set,
    reachedFailure: main?.reachedFailure ?? false,
    newRecord: null,
    main: entryFromLog(main),
    left: entryFromLog(left),
    dropRows: buildDropRows(exerciseId, set.setNumber, allLogs, unilateral),
  };
}

function buildGroupsFromLayout(layout: WorkoutSessionLayoutExercise[], logs: SetLog[]): SessionExerciseGroup[] {
  return layout.map((item) => ({
    key: item.key,
    exercise: item.exercise,
    restSeconds: item.restSeconds,
    unilateral: item.unilateral,
    sets: item.sets.map((set) =>
      rowFromLogs(item.exercise.id, set, logsOfLayoutSet(item.exercise.id, set, logs), logs, item.unilateral),
    ),
  }));
}

function appendUnmatchedLogs(groups: SessionExerciseGroup[], logs: SetLog[]): SessionExerciseGroup[] {
  const usedLogIds = new Set(groups.flatMap((group) => group.sets.flatMap((row) => [row.main.setLogId, row.left.setLogId])));
  const unmatched = logs.filter((log) => log.dropIndex === 0 && !usedLogIds.has(log.id));
  if (unmatched.length === 0) return groups;

  const next = groups.map((group) => ({ ...group, sets: [...group.sets] }));
  for (const exerciseId of new Set(unmatched.map((log) => log.exerciseId))) {
    const exerciseLogs = unmatched.filter((log) => log.exerciseId === exerciseId);
    let group = next.find((item) => item.exercise.id === exerciseId);
    if (!group) {
      group = {
        key: generateTempId(),
        exercise: exerciseLogs[0].exercise,
        restSeconds: null,
        unilateral: exerciseLogs.some((log) => log.side !== "BOTH"),
        sets: [],
      };
      next.push(group);
    }
    const targetGroup = group;
    const setNumbers = [...new Set(exerciseLogs.map((log) => log.setNumber))].sort((a, b) => a - b);
    for (const setNumber of setNumbers) {
      const setLogs = exerciseLogs.filter((log) => log.setNumber === setNumber);
      const set = { ...newLayoutSet(setNumber, setLogs[0].technique), plannedSetId: setLogs[0].plannedSetId };
      targetGroup.sets.push(rowFromLogs(exerciseId, set, setLogs, logs, targetGroup.unilateral));
    }
  }
  return next;
}

function groupsToWorkoutExercises(groups: SessionExerciseGroup[]): CreateWorkoutExercisePayload[] {
  return toWorkoutExercises(
    groups.map((group) => ({
      exerciseId: group.exercise.id,
      restSeconds: group.restSeconds,
      unilateral: group.unilateral,
      sets: group.sets,
    })),
  );
}

function templateToWorkoutExercises(workout: Workout): CreateWorkoutExercisePayload[] {
  return toWorkoutExercises(
    [...workout.exercises]
      .sort((a, b) => a.order - b.order)
      .map((we) => ({
        exerciseId: we.exercise.id,
        restSeconds: we.restSeconds,
        unilateral: we.unilateral,
        sets: [...we.sets].sort((a, b) => a.setNumber - b.setNumber),
      })),
  );
}

function buildInitialGroups(session: WorkoutSessionDetail, workout: Workout | null): SessionExerciseGroup[] {
  const layout = session.layout ?? (workout ? templateLayout(workout.exercises, session.setLogs) : []);
  return appendUnmatchedLogs(buildGroupsFromLayout(layout, session.setLogs), session.setLogs);
}

function groupKeyOfLatestLog(groups: SessionExerciseGroup[], logs: SetLog[]): string | null {
  const latest = logs.reduce<SetLog | null>(
    (current, log) => (current == null || log.updatedAt > current.updatedAt ? log : current),
    null,
  );
  if (!latest) return null;
  const owner = groups.find((group) =>
    group.sets.some((row) =>
      [row, ...row.dropRows].some((entries) => entries.main.setLogId === latest.id || entries.left.setLogId === latest.id),
    ),
  );
  return owner?.key ?? null;
}

function toLayout(groups: SessionExerciseGroup[]): WorkoutSessionLayoutExercise[] {
  return groups.map((group) => ({
    key: group.key,
    exercise: group.exercise,
    restSeconds: group.restSeconds,
    unilateral: group.unilateral,
    sets: group.sets.map((row) => ({
      key: row.key,
      plannedSetId: row.plannedSetId,
      setNumber: row.setNumber,
      targetRepsMin: row.targetRepsMin,
      targetRepsMax: row.targetRepsMax,
      targetRirMin: row.targetRirMin,
      targetRirMax: row.targetRirMax,
      targetDurationSec: row.targetDurationSec,
      technique: row.technique,
    })),
  }));
}

function toWorkoutExercises(
  items: { exerciseId: string; restSeconds: number | null; unilateral: boolean; sets: Omit<WorkoutSessionLayoutSet, "key" | "plannedSetId" | "setNumber">[] }[],
): CreateWorkoutExercisePayload[] {
  return items
    .filter((item) => item.sets.length > 0)
    .map((item, index) => ({
      exerciseId: item.exerciseId,
      order: index + 1,
      restSeconds: item.restSeconds ?? undefined,
      unilateral: item.unilateral,
      sets: item.sets.map((set, setIndex) => ({
        setNumber: setIndex + 1,
        targetRepsMin: set.targetRepsMin ?? undefined,
        targetRepsMax: set.targetRepsMax ?? undefined,
        targetRirMin: set.targetRirMin ?? undefined,
        targetRirMax: set.targetRirMax ?? undefined,
        targetDurationSec: set.targetDurationSec ?? undefined,
        technique: set.technique,
      })),
    }));
}

function formatElapsed(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export default function WorkoutSessionScreen() {
  const { id: sessionId } = useLocalSearchParams<{ id: string }>();
  const { t } = useLocale();
  const insets = useSafeAreaInsets();

  const sessionQuery = useQuery({
    queryKey: ["workout-session", sessionId],
    queryFn: () => getWorkoutSession(sessionId),
    gcTime: 0,
  });
  const session = sessionQuery.data;

  const workoutQuery = useQuery({
    queryKey: ["workout", session?.workoutId],
    queryFn: () => getWorkout(session!.workoutId!),
    enabled: !!session?.workoutId,
  });

  if (sessionQuery.isLoading || (session?.workoutId && workoutQuery.isLoading)) {
    return <SessionSkeleton />;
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

  const [initialState] = useState(() => {
    const initialGroups = buildInitialGroups(session, workout);
    return {
      groups: initialGroups,
      layoutJson: JSON.stringify(toLayout(initialGroups)),
      lastConfirmedGroupKey: groupKeyOfLatestLog(initialGroups, session.setLogs),
    };
  });
  const [groups, setGroups] = useState<SessionExerciseGroup[]>(initialState.groups);
  const savedLayoutJsonRef = useRef<string | null>(initialState.layoutJson);
  const layoutSaveChainRef = useRef<Promise<void>>(Promise.resolve());
  const sessionClosedRef = useRef(false);
  const layoutJson = useMemo(() => JSON.stringify(toLayout(groups)), [groups]);

  useEffect(() => {
    if (layoutJson === savedLayoutJsonRef.current) return;
    savedLayoutJsonRef.current = layoutJson;
    const layout = JSON.parse(layoutJson) as WorkoutSessionLayoutExercise[];
    layoutSaveChainRef.current = layoutSaveChainRef.current.then(async () => {
      if (sessionClosedRef.current) return;
      try {
        await updateWorkoutSession(sessionId, { layout });
      } catch {
        savedLayoutJsonRef.current = null;
      }
    });
  }, [layoutJson, sessionId]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finished, setFinished] = useState<{ durationMin: number } | null>(null);
  const [cancelSheetOpen, setCancelSheetOpen] = useState(false);
  const [finishSheetOpen, setFinishSheetOpen] = useState(false);
  const [exerciseMenuTarget, setExerciseMenuTarget] = useState<string | null>(null);
  const [restTimer, setRestTimer] = useState<{
    groupKey: string;
    exerciseName: string;
    startedAt: number;
    totalSeconds: number;
  } | null>(null);
  const [restRemainingSeconds, setRestRemainingSeconds] = useState(0);
  const [lastConfirmedGroupKey, setLastConfirmedGroupKey] = useState<string | null>(initialState.lastConfirmedGroupKey);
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

  function restAlarmContent() {
    return { title: t("activities.session.restAlarmTitle"), body: t("activities.session.restDone") };
  }

  function startRestTimer(groupKey: string, exerciseName: string, seconds: number) {
    // eslint-disable-next-line react-hooks/purity
    setRestTimer({ groupKey, exerciseName, startedAt: Date.now(), totalSeconds: seconds });
    void scheduleRestAlarm(seconds, restAlarmContent());
  }

  function handleStartRest() {
    const lastGroup = groups.find((item) => item.key === lastConfirmedGroupKey);
    const group = lastGroup && hasAnyLog(lastGroup) ? lastGroup : undefined;
    startRestTimer(
      group?.key ?? "",
      group ? getExerciseName(group.exercise, locale) : "",
      group?.restSeconds ?? DEFAULT_REST_SECONDS,
    );
  }

  function adjustRestTimer(deltaSeconds: number) {
    if (!restTimer) return;
    const next = { ...restTimer, totalSeconds: Math.max(0, restTimer.totalSeconds + deltaSeconds) };
    setRestTimer(next);
    const elapsedSeconds = Math.floor((Date.now() - next.startedAt) / 1000);
    void scheduleRestAlarm(Math.max(1, next.totalSeconds - elapsedSeconds), restAlarmContent());
  }

  function dismissRestTimer() {
    setRestTimer(null);
    void cancelRestAlarm();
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
          if (
            row.technique === "WARMUP" ||
            row.main.weight !== "" ||
            row.main.setLogId != null ||
            prefilledWeightKeys.current.has(row.key)
          ) {
            return row;
          }
          prefilledWeightKeys.current.add(row.key);
          groupChanged = true;
          const weight = toInputValue(lastPerformance.weight);
          return {
            ...row,
            main: { ...row.main, weight },
            left: row.left.weight === "" && row.left.setLogId == null ? { ...row.left, weight } : row.left,
          };
        });
        if (!groupChanged) return group;
        changed = true;
        return { ...group, sets: nextSets };
      });
      return changed ? next : list;
    });
  }, [lastPerformanceByExerciseId]);

  function invalidateDownstream() {
    void queryClient.invalidateQueries({ queryKey: ["weekly-balance"] });
    void queryClient.invalidateQueries({ queryKey: ["workout-volume-report"] });
  }

  async function deleteGroupLogs(group: SessionExerciseGroup) {
    for (const row of group.sets) {
      if (row.main.setLogId) await deleteSetLog(sessionId, row.main.setLogId);
      if (row.left.setLogId) await deleteSetLog(sessionId, row.left.setLogId);
      for (const drop of row.dropRows) {
        if (drop.main.setLogId) await deleteSetLog(sessionId, drop.main.setLogId);
        if (drop.left.setLogId) await deleteSetLog(sessionId, drop.left.setLogId);
      }
    }
  }

  function clearActiveSessionState() {
    void queryClient.invalidateQueries({ queryKey: ["workout-sessions"] });
    queryClient.setQueryData(["workout-sessions", "active"], null);
  }

  function confirmedSessionEntries(exerciseId: string, excludeSetKey: string): SideEntry[] {
    const entries: SideEntry[] = [];
    for (const group of groups) {
      if (group.exercise.id !== exerciseId) continue;
      for (const row of group.sets) {
        if (row.key === excludeSetKey || row.technique === "WARMUP") continue;
        for (const { entryKey } of sidesFor(group.unilateral)) {
          const entry = row[entryKey];
          if (entry.setLogId && !entry.dirty) entries.push(entry);
        }
      }
    }
    return entries;
  }

  function detectSetRecord(
    exerciseId: string,
    measurementType: Exercise["measurementType"],
    setKey: string,
    savedLogs: SetLog[],
  ): SetRecordBadge | null {
    const lastPerformance = lastPerformanceByExerciseId.get(exerciseId);
    const sessionEntries = confirmedSessionEntries(exerciseId, setKey);

    if (measurementType === "DURATION") {
      if (lastPerformance?.measurementType !== "DURATION") return null;
      const reference = Math.max(
        lastPerformance.maxDurationSec,
        ...sessionEntries.map((entry) => Number(entry.durationSec) || 0),
      );
      const best = Math.max(...savedLogs.map((log) => log.durationSec ?? 0));
      return best > reference ? { kind: "duration", durationSec: best } : null;
    }

    if (lastPerformance?.measurementType !== "REPS_WEIGHT" || !lastPerformance.recordSet) return null;
    const reference = pickRecordSet([
      lastPerformance.recordSet,
      ...sessionEntries.map((entry) => ({ weight: parseDecimalInput(entry.weight), reps: Number(entry.reps) })),
    ]);
    const candidate = pickRecordSet(savedLogs.map((log) => ({ weight: log.weight ?? 0, reps: log.reps ?? 0 })));
    if (!reference || !candidate) return null;
    const kind = strengthRecordKind(candidate, reference);
    return kind ? { kind, weight: candidate.weight, reps: candidate.reps } : null;
  }

  const saveSetMutation = useMutation({
    mutationFn: async ({ groupKey, setKey }: { groupKey: string; setKey: string }) => {
      const group = groups.find((item) => item.key === groupKey)!;
      const row = group.sets.find((item) => item.key === setKey)!;
      const measurementType = group.exercise.measurementType;
      const savedLogs: SetLog[] = [];
      for (const { side, entryKey } of sidesFor(group.unilateral)) {
        const entry = row[entryKey];
        const base = {
          exerciseId: group.exercise.id,
          plannedSetId: row.plannedSetId ?? undefined,
          setNumber: row.setNumber,
          technique: row.technique,
          side,
        };
        const payload =
          measurementType === "DURATION"
            ? { ...base, durationSec: Number(entry.durationSec) }
            : { ...base, reps: Number(entry.reps), weight: parseDecimalInput(entry.weight), reachedFailure: row.reachedFailure };
        const setLog = entry.setLogId
          ? await updateSetLog(sessionId, entry.setLogId, payload)
          : await createSetLog(sessionId, payload);
        updateEntry(groupKey, setKey, entryKey, { setLogId: setLog.id, dirty: false }, false);
        savedLogs.push(setLog);
      }
      return { groupKey, setKey, savedLogs, exerciseId: group.exercise.id, measurementType };
    },
    onSuccess: ({ groupKey, setKey, savedLogs, exerciseId, measurementType }) => {
      const row = groups.find((group) => group.key === groupKey)?.sets.find((item) => item.key === setKey);
      const newRecord =
        row && row.technique !== "WARMUP"
          ? detectSetRecord(exerciseId, measurementType, setKey, savedLogs)
          : null;
      updateRow(groupKey, setKey, { newRecord });
      invalidateDownstream();
      const savedGroup = groups.find((group) => group.key === groupKey);
      setLastConfirmedGroupKey(groupKey);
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
      for (const { side, entryKey } of sidesFor(group.unilateral)) {
        const entry = drop[entryKey];
        const payload = {
          exerciseId: group.exercise.id,
          setNumber: row.setNumber,
          dropIndex: drop.dropIndex,
          side,
          reps: Number(entry.reps),
          weight: parseDecimalInput(entry.weight),
        };
        const setLog = entry.setLogId
          ? await updateSetLog(sessionId, entry.setLogId, payload)
          : await createSetLog(sessionId, payload);
        updateDropEntry(groupKey, setKey, dropKey, entryKey, { setLogId: setLog.id, dirty: false });
      }
    },
    onSuccess: (_, { groupKey }) => {
      setLastConfirmedGroupKey(groupKey);
      invalidateDownstream();
    },
  });

  const finishMutation = useMutation({
    mutationFn: async ({ durationMin, saveToWorkout }: { durationMin: number; saveToWorkout: boolean }) => {
      if (saveToWorkout && workout) {
        await updateWorkout(workout.id, { name: workout.name, daysOfWeek: workout.daysOfWeek, exercises: groupsToWorkoutExercises(groups) });
      }
      sessionClosedRef.current = true;
      await layoutSaveChainRef.current;
      return updateWorkoutSession(sessionId, { durationMin });
    },
    onSuccess: (_, { durationMin, saveToWorkout }) => {
      if (saveToWorkout && workout) invalidateWorkoutQueries(queryClient, workout.id);
      invalidateDownstream();
      clearActiveSessionState();
      void cancelRestAlarm();
      setFinished({ durationMin });
    },
    onError: () => {
      sessionClosedRef.current = false;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      sessionClosedRef.current = true;
      await layoutSaveChainRef.current;
      return deleteWorkoutSession(sessionId);
    },
    onError: () => {
      sessionClosedRef.current = false;
    },
    onSuccess: () => {
      invalidateDownstream();
      clearActiveSessionState();
      setCancelSheetOpen(false);
      void cancelRestAlarm();
      router.push("/exercicios");
    },
  });

  const removeSetMutation = useMutation({
    mutationFn: async ({ groupKey, setKey }: { groupKey: string; setKey: string }) => {
      const group = groups.find((item) => item.key === groupKey)!;
      const row = group.sets.find((item) => item.key === setKey)!;
      if (row.main.setLogId) await deleteSetLog(sessionId, row.main.setLogId);
      if (row.left.setLogId) await deleteSetLog(sessionId, row.left.setLogId);
      for (const drop of row.dropRows) {
        if (drop.main.setLogId) await deleteSetLog(sessionId, drop.main.setLogId);
        if (drop.left.setLogId) await deleteSetLog(sessionId, drop.left.setLogId);
      }
      return { groupKey, setKey };
    },
    onSuccess: ({ groupKey, setKey }) => {
      setGroups((list) =>
        list.map((group) => (group.key !== groupKey ? group : { ...group, sets: group.sets.filter((row) => row.key !== setKey) })),
      );
      invalidateDownstream();
    },
  });

  const removeExerciseMutation = useMutation({
    mutationFn: async (groupKey: string) => {
      const group = groups.find((item) => item.key === groupKey)!;
      await deleteGroupLogs(group);
      return groupKey;
    },
    onSuccess: (groupKey) => {
      setGroups((list) => list.filter((group) => group.key !== groupKey));
      invalidateDownstream();
      setExerciseMenuTarget(null);
    },
  });

  const changeExerciseMutation = useMutation({
    mutationFn: async ({ groupKey, exercise }: { groupKey: string; exercise: Exercise }) => {
      const group = groups.find((item) => item.key === groupKey)!;
      await deleteGroupLogs(group);
      return { groupKey, exercise };
    },
    onSuccess: ({ groupKey, exercise }) => {
      setGroups((list) =>
        list.map((group) =>
          group.key !== groupKey
            ? group
            : {
                ...group,
                exercise,
                restSeconds: null,
                unilateral: exercise.laterality === "UNILATERAL",
                sets: [newAdHocSet(1)],
              },
        ),
      );
      invalidateDownstream();
      setExerciseMenuTarget(null);
    },
  });

  function handleChangeExercise(groupKey: string) {
    const excludeIds = groups.filter((group) => group.key !== groupKey).map((group) => group.exercise.id);
    setExerciseMenuTarget(null);
    openExercisePicker(excludeIds, (selected) => {
      if (selected[0]) changeExerciseMutation.mutate({ groupKey, exercise: selected[0] });
    });
  }

  function updateRow(groupKey: string, setKey: string, patch: Partial<SessionSetRow>) {
    setGroups((list) =>
      list.map((group) =>
        group.key !== groupKey ? group : { ...group, sets: group.sets.map((row) => (row.key === setKey ? { ...row, ...patch } : row)) },
      ),
    );
  }

  function updateEntry(groupKey: string, setKey: string, entryKey: EntryKey, patch: Partial<SideEntry>, resetBest = true) {
    setGroups((list) =>
      list.map((group) =>
        group.key !== groupKey
          ? group
          : {
              ...group,
              sets: group.sets.map((row) =>
                row.key !== setKey
                  ? row
                  : { ...row, [entryKey]: { ...row[entryKey], ...patch }, newRecord: resetBest ? null : row.newRecord },
              ),
            },
      ),
    );
  }

  function setGroupUnilateral(groupKey: string, unilateral: boolean) {
    setGroups((list) => list.map((group) => (group.key === groupKey ? { ...group, unilateral } : group)));
  }

  function updateDropEntry(groupKey: string, setKey: string, dropKey: string, entryKey: EntryKey, patch: Partial<SideEntry>) {
    setGroups((list) =>
      list.map((group) =>
        group.key !== groupKey
          ? group
          : {
              ...group,
              sets: group.sets.map((row) =>
                row.key !== setKey
                  ? row
                  : {
                      ...row,
                      dropRows: row.dropRows.map((drop) =>
                        drop.key === dropKey ? { ...drop, [entryKey]: { ...drop[entryKey], ...patch } } : drop,
                      ),
                    },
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
                  : { ...row, dropRows: [...row.dropRows, { key: generateTempId(), dropIndex: row.dropRows.length + 1, main: emptyEntry(), left: emptyEntry() }] },
              ),
            },
      ),
    );
  }

  function addAdHocExercises(selected: Exercise[]) {
    setGroups((list) => [
      ...list,
      ...selected.map((exercise) => ({
        key: generateTempId(),
        exercise,
        restSeconds: null,
        unilateral: exercise.laterality === "UNILATERAL",
        sets: [newAdHocSet(1)],
      })),
    ]);
  }

  function addAdHocSet(groupKey: string) {
    setGroups((list) =>
      list.map((group) => {
        if (group.key !== groupKey) return group;
        const previousSet = group.sets[group.sets.length - 1];
        const isDuration = group.exercise.measurementType === "DURATION";
        const carry = (entry: SideEntry | undefined): SideEntry =>
          isDuration ? { ...emptyEntry(), durationSec: entry?.durationSec ?? "" } : { ...emptyEntry(), weight: entry?.weight ?? "" };
        const nextSet = newAdHocSet(nextSetNumber(group.sets));
        return {
          ...group,
          sets: [...group.sets, { ...nextSet, main: carry(previousSet?.main), left: carry(previousSet?.left) }],
        };
      }),
    );
  }

  const pendingExercises = useMemo(
    () =>
      groups
        .map((group) => ({
          key: group.key,
          name: getExerciseName(group.exercise, locale),
          missing: group.sets.filter((row) => !isRowConfirmed(row, group.unilateral)).length,
        }))
        .filter((item) => item.missing > 0),
    [groups, locale],
  );

  const workoutChanged = useMemo(() => {
    if (!workout) return false;
    const sessionExercises = groupsToWorkoutExercises(groups);
    if (sessionExercises.length === 0) return false;
    return JSON.stringify(templateToWorkoutExercises(workout)) !== JSON.stringify(sessionExercises);
  }, [workout, groups]);

  function finishSession(saveToWorkout: boolean) {
    setFinishSheetOpen(false);
    const durationMin = Math.max(1, Math.round(elapsedSeconds / 60));
    finishMutation.mutate({ durationMin, saveToWorkout });
  }

  function handleFinishClick() {
    if (pendingExercises.length > 0 || workoutChanged) setFinishSheetOpen(true);
    else finishSession(false);
  }

  const loggedSets = useMemo(
    () => groups.reduce((sum, group) => sum + group.sets.filter((row) => isRowConfirmed(row, group.unilateral)).length, 0),
    [groups],
  );
  const volumeKg = useMemo(
    () =>
      groups.reduce(
        (sum, group) =>
          sum +
          group.sets.reduce((setSum, row) => {
            if (!isRowConfirmed(row, group.unilateral)) return setSum;
            const sidesVolume = rowEntries(row, group.unilateral).reduce((entrySum, entry) => entrySum + entryVolume(entry), 0);
            const dropVolume = row.dropRows.reduce(
              (dropSum, drop) =>
                dropSum +
                rowEntries(drop, group.unilateral)
                  .filter(isEntryConfirmed)
                  .reduce((entrySum, entry) => entrySum + entryVolume(entry), 0),
              0,
            );
            return setSum + sidesVolume + dropVolume;
          }, 0),
        0,
      ),
    [groups],
  );

  const techniqueOptions = SET_TECHNIQUE_OPTIONS.map((option) => ({
    value: option.value,
    label: t(`setTechnique.${option.value}`),
  }));
  const exerciseMenuGroup = exerciseMenuTarget ? groups.find((group) => group.key === exerciseMenuTarget) : null;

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

      {restTimer && (
        <Animated.View entering={FadeInUp} exiting={FadeOutUp}>
          <View className="mx-4 mb-3 flex-row items-center gap-3 rounded-md bg-card px-3 py-2.5">
            <View className="flex-1">
              <AppText variant="caption" color="mutedForeground" numberOfLines={1}>
                {restTimer.exerciseName !== ""
                  ? `${t("activities.session.restSheetTitle")} · ${restTimer.exerciseName}`
                  : t("activities.session.restSheetTitle")}
              </AppText>
              {restRemainingSeconds === 0 ? (
                <AppText variant="bodyMd" color="primary" style={{ fontFamily: fontFamily.semibold }}>
                  {t("activities.session.restDone")}
                </AppText>
              ) : (
                <AppText variant="numberLg">{formatElapsed(restRemainingSeconds)}</AppText>
              )}
            </View>
            <Pressable
              accessibilityLabel={t("activities.session.restSubtractLabel")}
              disabled={restRemainingSeconds === 0}
              onPress={() => adjustRestTimer(-REST_ADJUST_STEP_SECONDS)}
              className="size-9 items-center justify-center rounded-full border border-foreground"
              style={{ opacity: restRemainingSeconds === 0 ? 0.3 : 1 }}
            >
              <Minus size={18} color={colors.foreground} />
            </Pressable>
            <Pressable
              accessibilityLabel={t("activities.session.restAddLabel")}
              disabled={restRemainingSeconds === 0}
              onPress={() => adjustRestTimer(REST_ADJUST_STEP_SECONDS)}
              className="size-9 items-center justify-center rounded-full border border-foreground"
              style={{ opacity: restRemainingSeconds === 0 ? 0.3 : 1 }}
            >
              <Plus size={18} color={colors.foreground} />
            </Pressable>
            <Pressable
              accessibilityLabel={t("common.close")}
              onPress={dismissRestTimer}
              hitSlop={8}
              className="size-7 items-center justify-center"
            >
              <X size={18} color={colors.mutedForeground} />
            </Pressable>
          </View>
        </Animated.View>
      )}

      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 pb-28">
        {groups.map((group) => {
          const lastPerformance = lastPerformanceByExerciseId.get(group.exercise.id);
          return (
            <View key={group.key} className="gap-3 rounded-md bg-card p-3">
              <View className="gap-1">
                <View className="flex-row items-start gap-2">
                  <AppText variant="headingMd" style={{ flex: 1 }}>
                    {getExerciseName(group.exercise, locale)}
                  </AppText>
                  <Pressable
                    accessibilityLabel={t("activities.session.exerciseMenuAria")}
                    onPress={() => setExerciseMenuTarget(group.key)}
                    className="size-7 items-center justify-center rounded-full"
                  >
                    <Ellipsis size={18} color={colors.mutedForeground} />
                  </Pressable>
                </View>
                <View className="flex-row flex-wrap items-center gap-2">
                  <View className="rounded-md bg-muted px-2 py-0.5">
                    <AppText variant="caption" color="mutedForeground">
                      {t(`muscleGroup.${group.exercise.primaryMuscleGroup}`)}
                    </AppText>
                  </View>
                  {group.unilateral && (
                    <View className="rounded-md bg-muted px-2 py-0.5">
                      <AppText variant="caption" color="mutedForeground">
                        {t("activities.session.unilateralTag")}
                      </AppText>
                    </View>
                  )}
                  {group.restSeconds != null && (
                    <View className="flex-row items-center gap-1">
                      <Clock size={14} color={colors.mutedForeground} />
                      <AppText variant="caption" color="mutedForeground">
                        {t("activities.session.restBadge", { value: formatElapsed(group.restSeconds) })}
                      </AppText>
                    </View>
                  )}
                </View>
                {group.exercise.laterality === "OPTIONAL" && (
                  <View className="flex-row items-center justify-between gap-3 py-1">
                    <View className="flex-1">
                      <AppText variant="bodySm" style={{ fontFamily: fontFamily.semibold }}>
                        {t("activities.session.unilateralToggle")}
                      </AppText>
                      {hasAnyLog(group) && (
                        <AppText variant="caption" color="mutedForeground">
                          {t("activities.session.unilateralLockedHint")}
                        </AppText>
                      )}
                    </View>
                    <Switch
                      accessibilityLabel={t("activities.session.unilateralToggle")}
                      value={group.unilateral}
                      disabled={hasAnyLog(group)}
                      onValueChange={(value) => setGroupUnilateral(group.key, value)}
                      trackColor={{ true: colors.primary, false: colors.muted }}
                    />
                  </View>
                )}
                {lastPerformance && (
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
                    {lastPerformance.measurementType === "DURATION"
                      ? ` · ${t("activities.session.recordDuration", { max: String(lastPerformance.maxDurationSec) })}`
                      : lastPerformance.recordSet
                        ? ` · ${t("activities.session.record", {
                            weight: toInputValue(lastPerformance.recordSet.weight),
                            reps: String(lastPerformance.recordSet.reps),
                          })}`
                        : ""}
                  </AppText>
                )}
              </View>

              <View style={{ gap: 18 }}>
                {group.sets.map((row, rowIndex) => {
                  const isPendingThis =
                    saveSetMutation.isPending &&
                    saveSetMutation.variables?.groupKey === group.key &&
                    saveSetMutation.variables?.setKey === row.key;
                  const isDuration = group.exercise.measurementType === "DURATION";
                  const canConfirm = rowEntries(row, group.unilateral).every((entry) => isEntryFilled(entry, isDuration));
                  const confirmed = isRowConfirmed(row, group.unilateral);
                  const entryProps = {
                    isDuration,
                    targetDurationSec: row.targetDurationSec,
                    targetRepsMin: row.targetRepsMin,
                    targetRepsMax: row.targetRepsMax,
                  };
                  return (
                    <View key={row.key} className="gap-1.5">
                      <View className="flex-row items-center" style={{ gap: SET_ROW_GAP }}>
                        <View
                          className="shrink-0 items-center justify-center rounded-full bg-muted"
                          style={{ width: SET_NUMBER_SIZE, height: SET_NUMBER_SIZE }}
                        >
                          <AppText variant="bodySm" style={{ fontFamily: fontFamily.semibold }}>
                            {setLabel(group.sets, rowIndex)}
                          </AppText>
                        </View>
                        <View className="flex-1">
                          <DropdownSelect
                            value={row.technique}
                            options={techniqueOptions}
                            onSelect={(technique) => updateRow(group.key, row.key, { technique })}
                            accessibilityLabel={t("activities.session.techniqueSheetTitle")}
                            compact
                          />
                        </View>
                        <Pressable
                          accessibilityLabel={t("activities.session.removeSet")}
                          disabled={removeSetMutation.isPending}
                          onPress={() => removeSetMutation.mutate({ groupKey: group.key, setKey: row.key })}
                          hitSlop={6}
                          className="size-7 shrink-0 items-center justify-center rounded-full"
                        >
                          <Trash2 size={16} color={colors.mutedForeground} />
                        </Pressable>
                      </View>

                      <View className="flex-row items-center" style={{ gap: SET_ROW_GAP, marginTop: 6, paddingLeft: SET_CONTENT_INDENT }}>
                        {group.unilateral ? (
                          <View className="flex-1 gap-1.5">
                            <SetEntryInputs
                              {...entryProps}
                              entry={row.main}
                              sideLabel={t("activities.session.rightSideShort")}
                              sideAria={t("activities.session.rightSide")}
                              onChange={(patch) => updateEntry(group.key, row.key, "main", { ...patch, dirty: true })}
                            />
                            <SetEntryInputs
                              {...entryProps}
                              entry={row.left}
                              sideLabel={t("activities.session.leftSideShort")}
                              sideAria={t("activities.session.leftSide")}
                              onChange={(patch) => updateEntry(group.key, row.key, "left", { ...patch, dirty: true })}
                            />
                          </View>
                        ) : (
                          <SetEntryInputs
                            {...entryProps}
                            entry={row.main}
                            onChange={(patch) => updateEntry(group.key, row.key, "main", { ...patch, dirty: true })}
                          />
                        )}
                        <Pressable
                          accessibilityLabel={t("activities.session.confirmAria")}
                          disabled={!canConfirm || isPendingThis}
                          onPress={() => saveSetMutation.mutate({ groupKey: group.key, setKey: row.key })}
                          className="size-8 shrink-0 items-center justify-center rounded-full"
                          style={
                            confirmed
                              ? { backgroundColor: colors.workouts }
                              : { borderWidth: 1, borderColor: colors.foreground, opacity: canConfirm ? 1 : 0.3 }
                          }
                        >
                          <Check size={16} color={confirmed ? colors.background : colors.foreground} />
                        </Pressable>
                      </View>

                      {row.technique === "DROP_SET" &&
                        row.dropRows.map((drop) => {
                          const dropPending = saveDropMutation.isPending && saveDropMutation.variables?.dropKey === drop.key;
                          const dropCanConfirm = rowEntries(drop, group.unilateral).every((entry) => isEntryFilled(entry, false));
                          const dropConfirmed = isRowConfirmed(drop, group.unilateral);
                          const dropEntryProps = { isDuration: false, targetDurationSec: null, targetRepsMin: null, targetRepsMax: null };
                          return (
                            <View key={drop.key} className="flex-row items-center gap-2" style={{ paddingLeft: SET_CONTENT_INDENT }}>
                              <AppText variant="caption" color="mutedForeground">
                                {t("activities.session.dropLabel", { number: String(drop.dropIndex) })}
                              </AppText>
                              {group.unilateral ? (
                                <View className="flex-1 gap-1.5">
                                  <SetEntryInputs
                                    {...dropEntryProps}
                                    entry={drop.main}
                                    sideLabel={t("activities.session.rightSideShort")}
                                    sideAria={t("activities.session.rightSide")}
                                    onChange={(patch) => updateDropEntry(group.key, row.key, drop.key, "main", { ...patch, dirty: true })}
                                  />
                                  <SetEntryInputs
                                    {...dropEntryProps}
                                    entry={drop.left}
                                    sideLabel={t("activities.session.leftSideShort")}
                                    sideAria={t("activities.session.leftSide")}
                                    onChange={(patch) => updateDropEntry(group.key, row.key, drop.key, "left", { ...patch, dirty: true })}
                                  />
                                </View>
                              ) : (
                                <SetEntryInputs
                                  {...dropEntryProps}
                                  entry={drop.main}
                                  onChange={(patch) => updateDropEntry(group.key, row.key, drop.key, "main", { ...patch, dirty: true })}
                                />
                              )}
                              <Pressable
                                accessibilityLabel={t("activities.session.confirmAria")}
                                disabled={!dropCanConfirm || dropPending}
                                onPress={() => saveDropMutation.mutate({ groupKey: group.key, setKey: row.key, dropKey: drop.key })}
                                className="size-7 shrink-0 items-center justify-center rounded-full"
                                style={
                                  dropConfirmed
                                    ? { backgroundColor: colors.workouts }
                                    : { borderWidth: 1, borderColor: colors.foreground, opacity: dropCanConfirm ? 1 : 0.3 }
                                }
                              >
                                <Check size={14} color={dropConfirmed ? colors.background : colors.foreground} />
                              </Pressable>
                            </View>
                          );
                        })}

                      {row.technique === "DROP_SET" && (
                        <Pressable onPress={() => addDropRow(group.key, row.key)} className="self-start" style={{ paddingLeft: SET_CONTENT_INDENT }}>
                          <AppText variant="caption" color="primary" style={{ fontFamily: fontFamily.semibold }}>
                            + {t("activities.session.addDrop")}
                          </AppText>
                        </Pressable>
                      )}

                      {row.technique === "WARMUP" && (
                        <AppText variant="caption" color="mutedForeground" style={{ paddingLeft: SET_CONTENT_INDENT }}>
                          {t("activities.session.warmupNote")}
                        </AppText>
                      )}

                      {row.newRecord && (
                        <View className="flex-row items-center gap-1" style={{ paddingLeft: SET_CONTENT_INDENT }}>
                          <Trophy size={14} color={colors.primary} />
                          <AppText variant="caption" color="primary">
                            {recordBadgeText(row.newRecord, t)}
                          </AppText>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              <View className="flex-row items-center" style={{ marginTop: 10 }}>
                <Button label={t("activities.session.addSet")} variant="ghost" size="sm" onPress={() => addAdHocSet(group.key)} />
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

      <View style={{ paddingBottom: insetsBottom + 24, gap: 10 }} className="bg-background px-4 pt-2">
        <Button label={t("activities.session.startRestDefault")} variant="secondary" onPress={handleStartRest} />
        <Button
          label={finishMutation.isPending ? t("activities.session.finishing") : t("activities.session.finishButton")}
          disabled={finishMutation.isPending}
          onPress={handleFinishClick}
        />
      </View>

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

      {exerciseMenuGroup && (
        <BottomSheet open onOpenChange={(next) => !next && setExerciseMenuTarget(null)}>
          <AppText variant="headingMd">{getExerciseName(exerciseMenuGroup.exercise, locale)}</AppText>
          <Pressable onPress={() => handleChangeExercise(exerciseMenuGroup.key)}>
            <AppText variant="bodyMd" style={{ fontFamily: fontFamily.semibold }}>
              {t("activities.session.changeExerciseLink")}
            </AppText>
          </Pressable>
          <Pressable
            disabled={removeExerciseMutation.isPending}
            onPress={() => removeExerciseMutation.mutate(exerciseMenuGroup.key)}
          >
            <AppText variant="bodyMd" color="destructive" style={{ fontFamily: fontFamily.semibold }}>
              {removeExerciseMutation.isPending
                ? t("activities.session.removingExercise")
                : t("activities.session.removeExerciseLink")}
            </AppText>
          </Pressable>
        </BottomSheet>
      )}

      <BottomSheet open={finishSheetOpen} onOpenChange={setFinishSheetOpen}>
        <AppText variant="headingMd">
          {pendingExercises.length > 0
            ? t("activities.session.finishIncompleteTitle")
            : t("activities.session.updateWorkoutTitle")}
        </AppText>
        {pendingExercises.length > 0 && (
          <>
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
          </>
        )}
        {workoutChanged && workout && (
          <AppText variant="bodySm" color="mutedForeground">
            {t("activities.session.updateWorkoutDescription", { name: workout.name })}
          </AppText>
        )}
        {workoutChanged ? (
          <>
            <Button label={t("activities.session.updateWorkoutConfirm")} onPress={() => finishSession(true)} />
            <Button label={t("activities.session.updateWorkoutKeep")} variant="secondary" onPress={() => finishSession(false)} />
            <Button label={t("activities.session.continueWorkout")} variant="ghost" onPress={() => setFinishSheetOpen(false)} />
          </>
        ) : (
          <>
            <Button label={t("activities.session.continueWorkout")} onPress={() => setFinishSheetOpen(false)} />
            <Button label={t("activities.session.finishAnyway")} variant="ghost" onPress={() => finishSession(false)} />
          </>
        )}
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

function SetEntryInputs({
  entry,
  isDuration,
  targetDurationSec,
  targetRepsMin,
  targetRepsMax,
  sideLabel,
  sideAria,
  onChange,
}: {
  entry: SideEntry;
  isDuration: boolean;
  targetDurationSec: number | null;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  sideLabel?: string;
  sideAria?: string;
  onChange: (patch: Partial<SideEntry>) => void;
}) {
  const { t } = useLocale();
  return (
    <View className="flex-1 flex-row items-center gap-2">
      {sideLabel && (
        <View accessibilityLabel={sideAria} className="w-4 items-center">
          <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.semibold }}>
            {sideLabel}
          </AppText>
        </View>
      )}
      {isDuration ? (
        <View className="rounded-md border border-input px-2 py-1">
          <TextInput
            keyboardType="number-pad"
            inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
            accessibilityLabel={sideAria}
            placeholder={targetDurationSec != null ? String(targetDurationSec) : t("activities.session.durationPlaceholder")}
            placeholderTextColor={colors.mutedForeground}
            value={entry.durationSec}
            onChangeText={(text) => {
              const next = sanitizeIntegerInput(text);
              if (next !== null) onChange({ durationSec: next });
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
              accessibilityLabel={sideAria}
              placeholder={t("activities.session.weightPlaceholder")}
              placeholderTextColor={colors.mutedForeground}
              value={entry.weight}
              onChangeText={(text) => {
                const next = sanitizeDecimalInput(text);
                if (next !== null) onChange({ weight: next });
              }}
              style={[textStyles.bodyMd, { color: colors.foreground, width: 76 }]}
            />
          </View>
          <View className="rounded-md border border-input px-2 py-1">
            <TextInput
              keyboardType="number-pad"
              inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
              accessibilityLabel={sideAria}
              placeholder={
                targetRepsMin != null || targetRepsMax != null
                  ? `${targetRepsMin ?? "?"}-${targetRepsMax ?? "?"}`
                  : t("activities.session.repsPlaceholder")
              }
              placeholderTextColor={colors.mutedForeground}
              value={entry.reps}
              onChangeText={(text) => {
                const next = sanitizeIntegerInput(text);
                if (next !== null) onChange({ reps: next });
              }}
              style={[textStyles.bodyMd, { color: colors.foreground, width: 60 }]}
            />
          </View>
          {entry.weight !== "" && entry.reps !== "" && (
            <AppText variant="caption" color="mutedForeground">
              {t("activities.session.setVolume", { value: String(Math.round(entryVolume(entry))) })}
            </AppText>
          )}
        </>
      )}
    </View>
  );
}
