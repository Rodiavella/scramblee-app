import { useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import { ArrowDown, ArrowUp, ChevronDown, Trash2 } from "lucide-react-native";
import { BackHandler, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from "react-native";
import Animated, { LayoutAnimationConfig, SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { ApiError } from "@/api/client";
import type { CreateWorkoutPayload } from "@/api/workouts";
import { openExercisePicker } from "@/lib/exercise-picker-bridge";
import { getExerciseName } from "@/lib/exercise-name";
import { sanitizeIntegerInput } from "@/lib/decimal-input";
import { useLocale } from "@/i18n";
import type { TranslationKey } from "@/i18n/translate";
import { generateTempId } from "@/lib/temp-id";
import { DAY_OF_WEEK_OPTIONS, SET_TECHNIQUE_OPTIONS } from "@/lib/workout-constants";
import { colors } from "@/theme/colors";
import { fontFamily, textStyles } from "@/theme/typography";
import type { DayOfWeek, Exercise, SetTechnique } from "@/types/exercise";
import type { Workout } from "@/types/workout";

export type BuilderSet = {
  tempId: string;
  setNumber: number;
  repsMin: string;
  repsMax: string;
  rirMin: string;
  rirMax: string;
  durationSec: string;
  technique: SetTechnique;
};

export type BuilderExercise = {
  tempId: string;
  exercise: Exercise;
  restSeconds: string;
  unilateral: boolean;
  sets: BuilderSet[];
};

const REST_SECONDS_OPTIONS = ["", "60", "90", "120", "180", "300"] as const;

function restSecondsLabel(value: string, t: (key: TranslationKey) => string): string {
  if (value === "") return t("workoutBuilder.restNone");
  const totalSeconds = Number(value);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function isDurationExercise(item: BuilderExercise): boolean {
  return item.exercise.measurementType === "DURATION";
}

function newSet(setNumber: number): BuilderSet {
  return {
    tempId: generateTempId(),
    setNumber,
    repsMin: "",
    repsMax: "",
    rirMin: "",
    rirMax: "",
    durationSec: "",
    technique: "STANDARD",
  };
}

function defaultBuilderSets(exercise: Exercise): BuilderSet[] {
  const isDuration = exercise.measurementType === "DURATION";
  return [1, 2, 3].map((setNumber) =>
    isDuration ? { ...newSet(setNumber), durationSec: "60" } : { ...newSet(setNumber), repsMin: "8", repsMax: "12" },
  );
}

export function workoutToBuilderExercises(workout: Workout): BuilderExercise[] {
  return [...workout.exercises]
    .sort((a, b) => a.order - b.order)
    .map((workoutExercise) => ({
      tempId: generateTempId(),
      exercise: workoutExercise.exercise,
      restSeconds: workoutExercise.restSeconds != null ? String(workoutExercise.restSeconds) : "",
      unilateral: workoutExercise.unilateral,
      sets: [...workoutExercise.sets]
        .sort((a, b) => a.setNumber - b.setNumber)
        .map((set) => ({
          tempId: generateTempId(),
          setNumber: set.setNumber,
          repsMin: set.targetRepsMin != null ? String(set.targetRepsMin) : "",
          repsMax: set.targetRepsMax != null ? String(set.targetRepsMax) : "",
          rirMin: set.targetRirMin != null ? String(set.targetRirMin) : "",
          rirMax: set.targetRirMax != null ? String(set.targetRirMax) : "",
          durationSec: set.targetDurationSec != null ? String(set.targetDurationSec) : "",
          technique: set.technique,
        })),
    }));
}

function serializeForComparison(name: string, daysOfWeek: DayOfWeek[], exercises: BuilderExercise[]) {
  return JSON.stringify({
    name: name.trim(),
    daysOfWeek: [...daysOfWeek].sort(),
    exercises: exercises.map((item) => ({
      exerciseId: item.exercise.id,
      restSeconds: item.restSeconds,
      unilateral: item.unilateral,
      sets: item.sets.map((set) => ({
        repsMin: set.repsMin,
        repsMax: set.repsMax,
        rirMin: set.rirMin,
        rirMax: set.rirMax,
        durationSec: set.durationSec,
        technique: set.technique,
      })),
    })),
  });
}

function setLabel(set: BuilderSet): string {
  if (set.technique === "WARMUP") return "A";
  if (set.technique === "DROP_SET") return "D";
  return String(set.setNumber);
}

function hasRangeError(min: string, max: string): boolean {
  return min !== "" && max !== "" && Number(min) > Number(max);
}

type WorkoutBuilderFormProps = {
  initialName?: string;
  initialDaysOfWeek?: DayOfWeek[];
  initialExercises?: BuilderExercise[];
  onSubmit: (payload: CreateWorkoutPayload) => void;
  isPending: boolean;
  error: unknown;
  submitLabel: string;
  backHref: "/exercicios";
  onDelete?: () => void;
  isDeleting?: boolean;
};

export function WorkoutBuilderForm({
  initialName = "",
  initialDaysOfWeek = [],
  initialExercises = [],
  onSubmit,
  isPending,
  error,
  submitLabel,
  backHref,
  onDelete,
  isDeleting,
}: WorkoutBuilderFormProps) {
  const { locale, t } = useLocale();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(initialName);
  const [daysOfWeek, setDaysOfWeek] = useState<DayOfWeek[]>(initialDaysOfWeek);
  const [exercises, setExercises] = useState<BuilderExercise[]>(initialExercises);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [restSheetExerciseTempId, setRestSheetExerciseTempId] = useState<string | null>(null);
  const [techniqueTarget, setTechniqueTarget] = useState<{ exerciseTempId: string; setTempId: string } | null>(null);
  const [step, setStep] = useState<"details" | "exercises">("details");

  useEffect(() => {
    if (step !== "exercises") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setStep("details");
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  const [initialSnapshot] = useState(() => serializeForComparison(initialName, initialDaysOfWeek, initialExercises));
  const isDirty = useMemo(
    () => serializeForComparison(name, daysOfWeek, exercises) !== initialSnapshot,
    [name, daysOfWeek, exercises, initialSnapshot],
  );

  function toggleDay(day: DayOfWeek) {
    setDaysOfWeek((days) => (days.includes(day) ? days.filter((d) => d !== day) : [...days, day]));
  }

  function handleClose() {
    if (isDirty) setDiscardDialogOpen(true);
    else router.push(backHref);
  }

  function handleAddExercise() {
    openExercisePicker(exercises.map((item) => item.exercise.id), (selected) => {
      setExercises((list) => [
        ...list,
        ...selected.map((exercise) => ({
          tempId: generateTempId(),
          exercise,
          restSeconds: "",
          unilateral: exercise.laterality === "UNILATERAL",
          sets: defaultBuilderSets(exercise),
        })),
      ]);
    });
  }

  function updateExercise(tempId: string, patch: Partial<BuilderExercise>) {
    setExercises((list) => list.map((item) => (item.tempId === tempId ? { ...item, ...patch } : item)));
  }

  function removeExercise(tempId: string) {
    setExercises((list) => list.filter((item) => item.tempId !== tempId));
  }

  function moveExercise(tempId: string, direction: -1 | 1) {
    setExercises((list) => {
      const index = list.findIndex((item) => item.tempId === tempId);
      const newIndex = index + direction;
      if (index === -1 || newIndex < 0 || newIndex >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[newIndex]] = [copy[newIndex], copy[index]];
      return copy;
    });
  }

  function addSet(exerciseTempId: string) {
    setExercises((list) =>
      list.map((item) => {
        if (item.tempId !== exerciseTempId) return item;
        const previousSet = item.sets[item.sets.length - 1];
        const carriedOver = previousSet
          ? {
              repsMin: previousSet.repsMin,
              repsMax: previousSet.repsMax,
              rirMin: previousSet.rirMin,
              rirMax: previousSet.rirMax,
              durationSec: previousSet.durationSec,
            }
          : {};
        return { ...item, sets: [...item.sets, { ...newSet(item.sets.length + 1), ...carriedOver }] };
      }),
    );
  }

  function removeSet(exerciseTempId: string, setTempId: string) {
    setExercises((list) =>
      list.map((item) =>
        item.tempId === exerciseTempId
          ? {
              ...item,
              sets: item.sets.filter((set) => set.tempId !== setTempId).map((set, index) => ({ ...set, setNumber: index + 1 })),
            }
          : item,
      ),
    );
  }

  function updateSet(exerciseTempId: string, setTempId: string, patch: Partial<BuilderSet>) {
    setExercises((list) =>
      list.map((item) =>
        item.tempId === exerciseTempId
          ? { ...item, sets: item.sets.map((set) => (set.tempId === setTempId ? { ...set, ...patch } : set)) }
          : item,
      ),
    );
  }

  const hasInvalidRanges = exercises.some((item) =>
    item.sets.some((set) => hasRangeError(set.repsMin, set.repsMax) || hasRangeError(set.rirMin, set.rirMax)),
  );

  const canContinue = name.trim().length > 0;

  const canSubmit =
    name.trim().length > 0 && exercises.length > 0 && exercises.every((item) => item.sets.length > 0) && !hasInvalidRanges && isDirty;

  function handleSubmit() {
    if (!canSubmit) return;
    onSubmit({
      name: name.trim(),
      daysOfWeek,
      exercises: exercises.map((item, index) => ({
        exerciseId: item.exercise.id,
        order: index + 1,
        restSeconds: item.restSeconds ? Number(item.restSeconds) : undefined,
        unilateral: item.unilateral,
        sets: item.sets.map((set) =>
          isDurationExercise(item)
            ? { setNumber: set.setNumber, targetDurationSec: set.durationSec ? Number(set.durationSec) : undefined, technique: set.technique }
            : {
                setNumber: set.setNumber,
                targetRepsMin: set.repsMin ? Number(set.repsMin) : undefined,
                targetRepsMax: set.repsMax ? Number(set.repsMax) : undefined,
                targetRirMin: set.rirMin ? Number(set.rirMin) : undefined,
                targetRirMax: set.rirMax ? Number(set.rirMax) : undefined,
                technique: set.technique,
              },
        ),
      })),
    });
  }

  const techniqueExercise = techniqueTarget ? exercises.find((item) => item.tempId === techniqueTarget.exerciseTempId) : null;
  const techniqueSet = techniqueExercise ? techniqueExercise.sets.find((set) => set.tempId === techniqueTarget!.setTempId) : null;
  const restSheetExercise = restSheetExerciseTempId ? exercises.find((item) => item.tempId === restSheetExerciseTempId) : null;

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 12 }} className="flex-row items-center gap-3 px-4 pb-3">
        <AppText variant="headingLg">{onDelete ? t("workoutBuilder.editTitle") : t("workoutBuilder.newTitle")}</AppText>
      </View>

      <View className="flex-1 overflow-hidden">
        <LayoutAnimationConfig skipEntering>
          {step === "details" ? (
            <Animated.View key="details" entering={SlideInLeft} exiting={SlideOutLeft} style={StyleSheet.absoluteFill}>
              <ScrollView className="flex-1" contentContainerClassName="gap-6 px-4 pb-2 pt-10" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
                <View style={{ gap: 12 }}>
                  <AppText variant="label">{t("workoutBuilder.nameLabel")}</AppText>
                  <TextInput
                    accessibilityLabel={t("workoutBuilder.nameLabel")}
                    placeholder={t("workoutBuilder.namePlaceholder")}
                    placeholderTextColor={colors.mutedForeground}
                    value={name}
                    onChangeText={setName}
                    style={[textStyles.headingLg, { color: colors.foreground, paddingVertical: 4 }]}
                  />
                </View>

                <View style={{ gap: 12 }}>
                  <AppText variant="label">{t("workoutBuilder.daysQuestion")}</AppText>
                  <View className="flex-row flex-wrap gap-2">
                    {DAY_OF_WEEK_OPTIONS.map((option) => {
                      const active = daysOfWeek.includes(option.value);
                      return (
                        <Pressable
                          key={option.value}
                          accessibilityLabel={t(`dayOfWeek.${option.value}`)}
                          onPress={() => toggleDay(option.value)}
                          className="size-[38px] items-center justify-center rounded-full"
                          style={{
                            backgroundColor: active ? colors.foreground : "transparent",
                            borderWidth: active ? 0 : 1,
                            borderColor: colors.border,
                          }}
                        >
                          <AppText variant="bodySm" style={{ color: active ? colors.background : colors.mutedForeground, fontFamily: fontFamily.semibold }}>
                            {t(`dayOfWeek.${option.value}`).charAt(0)}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </View>
                  <AppText variant="caption" color="mutedForeground">
                    {daysOfWeek.length > 0 ? t("workoutBuilder.daysSummary", { count: String(daysOfWeek.length) }) : t("workoutBuilder.daysSummaryNone")}
                  </AppText>
                </View>

                {onDelete && (
                  <Button label={t("workoutBuilder.deleteWorkout")} variant="ghost" onPress={() => setDeleteDialogOpen(true)} />
                )}
              </ScrollView>
            </Animated.View>
          ) : (
            <Animated.View key="exercises" entering={SlideInRight} exiting={SlideOutRight} style={StyleSheet.absoluteFill}>
              <ScrollView className="flex-1" contentContainerClassName="gap-6 px-4 py-2" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
                {exercises.map((builderExercise, exerciseIndex) => (
                  <View key={builderExercise.tempId} className="gap-3 rounded-md bg-card p-3">
                    <View className="flex-row items-start justify-between">
                      <View className="gap-1">
                        <AppText variant="headingMd">{getExerciseName(builderExercise.exercise, locale)}</AppText>
                        <View className="flex-row gap-1.5">
                          <View className="self-start rounded-md bg-muted px-2 py-0.5">
                            <AppText variant="caption" color="mutedForeground">
                              {t(`muscleGroup.${builderExercise.exercise.primaryMuscleGroup}`)}
                            </AppText>
                          </View>
                          {builderExercise.exercise.laterality === "UNILATERAL" && (
                            <View className="self-start rounded-md bg-muted px-2 py-0.5">
                              <AppText variant="caption" color="mutedForeground">
                                {t("workoutBuilder.unilateralTag")}
                              </AppText>
                            </View>
                          )}
                        </View>
                      </View>
                      <View className="flex-row items-center gap-3">
                        <Pressable
                          accessibilityLabel={t("workoutBuilder.moveUpAria")}
                          disabled={exerciseIndex === 0}
                          onPress={() => moveExercise(builderExercise.tempId, -1)}
                          style={{ opacity: exerciseIndex === 0 ? 0.3 : 1 }}
                        >
                          <ArrowUp size={16} color={colors.mutedForeground} />
                        </Pressable>
                        <Pressable
                          accessibilityLabel={t("workoutBuilder.moveDownAria")}
                          disabled={exerciseIndex === exercises.length - 1}
                          onPress={() => moveExercise(builderExercise.tempId, 1)}
                          style={{ opacity: exerciseIndex === exercises.length - 1 ? 0.3 : 1 }}
                        >
                          <ArrowDown size={16} color={colors.mutedForeground} />
                        </Pressable>
                        <Pressable accessibilityLabel={t("workoutBuilder.removeExerciseAria")} onPress={() => removeExercise(builderExercise.tempId)}>
                          <Trash2 size={16} color={colors.mutedForeground} />
                        </Pressable>
                      </View>
                    </View>

                    {builderExercise.exercise.laterality === "OPTIONAL" && (
                      <View className="flex-row items-center justify-between gap-3">
                        <View className="flex-1">
                          <AppText variant="bodySm" style={{ fontFamily: fontFamily.semibold }}>
                            {t("workoutBuilder.unilateralLabel")}
                          </AppText>
                          <AppText variant="caption" color="mutedForeground">
                            {t("workoutBuilder.unilateralHint")}
                          </AppText>
                        </View>
                        <Switch
                          accessibilityLabel={t("workoutBuilder.unilateralLabel")}
                          value={builderExercise.unilateral}
                          onValueChange={(value) => updateExercise(builderExercise.tempId, { unilateral: value })}
                          trackColor={{ true: colors.primary, false: colors.muted }}
                        />
                      </View>
                    )}

                    <View className="gap-1">
                      <AppText variant="caption" color="mutedForeground">
                        {t("workoutBuilder.restLabel")}
                      </AppText>
                      <Pressable
                        onPress={() => setRestSheetExerciseTempId(builderExercise.tempId)}
                        className="flex-row items-center gap-1.5 self-start rounded-md border border-input px-2 py-1"
                      >
                        <AppText variant="bodySm">{restSecondsLabel(builderExercise.restSeconds, t)}</AppText>
                        <ChevronDown size={14} color={colors.mutedForeground} />
                      </Pressable>
                    </View>

                    <View className="gap-2">
                      {builderExercise.sets.map((set) => {
                        const repsError = hasRangeError(set.repsMin, set.repsMax);
                        const rirError = hasRangeError(set.rirMin, set.rirMax);
                        return (
                          <View key={set.tempId} className="gap-1.5 rounded-md bg-muted/40 p-2">
                            <View className="flex-row items-center gap-2">
                              <Pressable
                                onPress={() => setTechniqueTarget({ exerciseTempId: builderExercise.tempId, setTempId: set.tempId })}
                                className="size-7 shrink-0 items-center justify-center rounded-full bg-muted"
                              >
                                <AppText variant="caption" style={{ fontFamily: fontFamily.semibold }}>
                                  {setLabel(set)}
                                </AppText>
                              </Pressable>
                              {isDurationExercise(builderExercise) ? (
                                <>
                                  <View className="rounded-md border border-input px-2 py-1">
                                    <TextInput
                                      keyboardType="number-pad"
                                      inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                      placeholder={t("workoutBuilder.durationPlaceholder")}
                                      placeholderTextColor={colors.mutedForeground}
                                      value={set.durationSec}
                                      onChangeText={(text) => {
                                        const next = sanitizeIntegerInput(text);
                                        if (next !== null) updateSet(builderExercise.tempId, set.tempId, { durationSec: next });
                                      }}
                                      style={[textStyles.bodySm, { color: colors.foreground, width: 80 }]}
                                    />
                                  </View>
                                  <AppText variant="caption" color="mutedForeground">
                                    {t("workoutBuilder.durationUnit")}
                                  </AppText>
                                </>
                              ) : (
                                <>
                                  <View className="rounded-md border border-input px-2 py-1">
                                    <TextInput
                                      keyboardType="number-pad"
                                      inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                      placeholder={t("workoutBuilder.repsMinPlaceholder")}
                                      placeholderTextColor={colors.mutedForeground}
                                      value={set.repsMin}
                                      onChangeText={(text) => {
                                        const next = sanitizeIntegerInput(text);
                                        if (next !== null) updateSet(builderExercise.tempId, set.tempId, { repsMin: next });
                                      }}
                                      style={[textStyles.bodySm, { color: colors.foreground, width: 44 }]}
                                    />
                                  </View>
                                  <AppText variant="bodySm" color="mutedForeground">
                                    –
                                  </AppText>
                                  <View className="rounded-md border border-input px-2 py-1">
                                    <TextInput
                                      keyboardType="number-pad"
                                      inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                      placeholder={t("workoutBuilder.repsMaxPlaceholder")}
                                      placeholderTextColor={colors.mutedForeground}
                                      value={set.repsMax}
                                      onChangeText={(text) => {
                                        const next = sanitizeIntegerInput(text);
                                        if (next !== null) updateSet(builderExercise.tempId, set.tempId, { repsMax: next });
                                      }}
                                      style={[textStyles.bodySm, { color: colors.foreground, width: 44 }]}
                                    />
                                  </View>
                                  <AppText variant="caption" color="mutedForeground">
                                    {t("workoutBuilder.repsUnit")}
                                  </AppText>
                                </>
                              )}
                              {builderExercise.sets.length > 1 && (
                                <Pressable
                                  accessibilityLabel={t("workoutBuilder.removeSetAria")}
                                  onPress={() => removeSet(builderExercise.tempId, set.tempId)}
                                  className="ml-auto"
                                >
                                  <Trash2 size={14} color={colors.mutedForeground} />
                                </Pressable>
                              )}
                            </View>
                            {repsError && (
                              <AppText variant="caption" color="destructive" style={{ paddingLeft: 36 }}>
                                {t("workoutBuilder.repsRangeError")}
                              </AppText>
                            )}
                            {!isDurationExercise(builderExercise) && (
                              <View className="flex-row items-center gap-2" style={{ paddingLeft: 36 }}>
                                <View className="rounded-md border border-input px-2 py-1">
                                  <TextInput
                                    keyboardType="number-pad"
                                    inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                    placeholder={t("workoutBuilder.repsMinPlaceholder")}
                                    placeholderTextColor={colors.mutedForeground}
                                    value={set.rirMin}
                                    onChangeText={(text) => {
                                      const next = sanitizeIntegerInput(text);
                                      if (next !== null) updateSet(builderExercise.tempId, set.tempId, { rirMin: next });
                                    }}
                                    style={[textStyles.bodySm, { color: colors.foreground, width: 44 }]}
                                  />
                                </View>
                                <AppText variant="bodySm" color="mutedForeground">
                                  –
                                </AppText>
                                <View className="rounded-md border border-input px-2 py-1">
                                  <TextInput
                                    keyboardType="number-pad"
                                    inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                                    placeholder={t("workoutBuilder.repsMaxPlaceholder")}
                                    placeholderTextColor={colors.mutedForeground}
                                    value={set.rirMax}
                                    onChangeText={(text) => {
                                      const next = sanitizeIntegerInput(text);
                                      if (next !== null) updateSet(builderExercise.tempId, set.tempId, { rirMax: next });
                                    }}
                                    style={[textStyles.bodySm, { color: colors.foreground, width: 44 }]}
                                  />
                                </View>
                                <AppText variant="caption" color="mutedForeground">
                                  {t("workoutBuilder.rirUnit")}
                                </AppText>
                              </View>
                            )}
                            {rirError && (
                              <AppText variant="caption" color="destructive" style={{ paddingLeft: 36 }}>
                                {t("workoutBuilder.rirRangeError")}
                              </AppText>
                            )}
                          </View>
                        );
                      })}
                    </View>

                    <View className="flex-row items-center justify-between">
                      <Button label={t("workoutBuilder.addSet")} variant="ghost" size="sm" onPress={() => addSet(builderExercise.tempId)} />
                      <AppText variant="caption" color="mutedForeground">
                        {t("workoutBuilder.abbreviationLegend")}
                      </AppText>
                    </View>
                  </View>
                ))}

                {exercises.length === 0 && (
                  <AppText variant="bodySm" color="mutedForeground">
                    {t("workoutBuilder.emptyExercisesHint")}
                  </AppText>
                )}

                <Button label={t("workoutBuilder.addExercise")} variant="secondary" onPress={handleAddExercise} />

                {error != null && (
                  <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
                    {error instanceof ApiError ? error.message : t("workoutBuilder.genericError")}
                  </AppText>
                )}
              </ScrollView>
            </Animated.View>
          )}
        </LayoutAnimationConfig>
      </View>

      <View style={{ paddingBottom: insets.bottom + 24 }} className="flex-row gap-3 bg-background px-4 pt-2">
        {step === "details" ? (
          <>
            <Button label={t("common.cancel")} variant="ghost" className="flex-1" onPress={handleClose} />
            <Button label={t("common.next")} className="flex-1" disabled={!canContinue} onPress={() => setStep("exercises")} />
          </>
        ) : (
          <>
            <Button label={t("common.back")} variant="ghost" className="flex-1" onPress={() => setStep("details")} />
            <Button label={isPending ? t("workoutBuilder.saving") : submitLabel} className="flex-1" disabled={!canSubmit || isPending} onPress={handleSubmit} />
          </>
        )}
      </View>

      {restSheetExercise && (
        <OptionListSheet
          open
          onOpenChange={() => setRestSheetExerciseTempId(null)}
          options={REST_SECONDS_OPTIONS.map((value) => ({ value, label: restSecondsLabel(value, t) }))}
          value={restSheetExercise.restSeconds}
          onSelect={(value) => updateExercise(restSheetExercise.tempId, { restSeconds: value })}
        />
      )}

      {techniqueExercise && techniqueSet && (
        <OptionListSheet
          open
          onOpenChange={() => setTechniqueTarget(null)}
          options={SET_TECHNIQUE_OPTIONS.map((option) => ({ value: option.value, label: t(`setTechnique.${option.value}`) }))}
          value={techniqueSet.technique}
          onSelect={(value) => updateSet(techniqueExercise.tempId, techniqueSet.tempId, { technique: value })}
        />
      )}

      <ConfirmDialog
        open={discardDialogOpen}
        onOpenChange={setDiscardDialogOpen}
        title={t("workoutBuilder.discardDialogTitle")}
        description={t("workoutBuilder.discardDialogDescription")}
        confirmLabel={t("workoutBuilder.discardAndBack")}
        onConfirm={() => router.push(backHref)}
      />

      {onDelete && (
        <ConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title={t("workoutBuilder.deleteDialogTitle")}
          description={t("workoutBuilder.deleteDialogDescription")}
          confirmLabel={t("common.delete")}
          confirmDisabled={isDeleting}
          onConfirm={onDelete}
        />
      )}
    </View>
  );
}
