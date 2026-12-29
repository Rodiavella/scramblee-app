import { useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import { Clock, Ellipsis, Trash2 } from "lucide-react-native";
import { BackHandler, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from "react-native";
import Animated, { LayoutAnimationConfig, SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DropdownSelect } from "@/components/ui/DropdownSelect";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/api/client";
import type { CreateWorkoutPayload } from "@/api/workouts";
import { openExercisePicker } from "@/lib/exercise-picker-bridge";
import { getExerciseName } from "@/lib/exercise-name";
import { sanitizeIntegerInput } from "@/lib/decimal-input";
import { useLocale } from "@/i18n";
import type { TranslationKey } from "@/i18n/translate";
import { SET_CONTENT_INDENT, SET_NUMBER_SIZE, SET_ROW_GAP, setLabel } from "@/lib/set-row-layout";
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
  const [exerciseMenuTarget, setExerciseMenuTarget] = useState<string | null>(null);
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
    !isDurationExercise(item) && item.sets.some((set) => hasRangeError(set.repsMin, set.repsMax)),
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

  const techniqueOptions = SET_TECHNIQUE_OPTIONS.map((option) => ({ value: option.value, label: t(`setTechnique.${option.value}`) }));
  const exerciseMenuIndex = exerciseMenuTarget ? exercises.findIndex((item) => item.tempId === exerciseMenuTarget) : -1;
  const exerciseMenuItem = exerciseMenuIndex >= 0 ? exercises[exerciseMenuIndex] : null;

  function handleMenuMove(direction: -1 | 1) {
    if (!exerciseMenuItem) return;
    moveExercise(exerciseMenuItem.tempId, direction);
    setExerciseMenuTarget(null);
  }

  function handleMenuRemove() {
    if (!exerciseMenuItem) return;
    removeExercise(exerciseMenuItem.tempId);
    setExerciseMenuTarget(null);
  }

  function handleMenuChange() {
    if (!exerciseMenuItem) return;
    const tempId = exerciseMenuItem.tempId;
    const excludeIds = exercises.filter((item) => item.tempId !== tempId).map((item) => item.exercise.id);
    setExerciseMenuTarget(null);
    openExercisePicker(excludeIds, (selected) => {
      const exercise = selected[0];
      if (!exercise) return;
      updateExercise(tempId, {
        exercise,
        unilateral: exercise.laterality === "UNILATERAL",
        sets: defaultBuilderSets(exercise),
      });
    });
  }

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
                  <TextField
                    accessibilityLabel={t("workoutBuilder.nameLabel")}
                    placeholder={t("workoutBuilder.namePlaceholder")}
                    value={name}
                    onChangeText={setName}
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
              <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 py-2" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
                {exercises.map((builderExercise) => {
                  const isDuration = isDurationExercise(builderExercise);
                  return (
                    <View key={builderExercise.tempId} className="gap-3 rounded-md bg-card p-3">
                      <View className="gap-1">
                        <View className="flex-row items-start gap-2">
                          <AppText variant="headingMd" style={{ flex: 1 }}>
                            {getExerciseName(builderExercise.exercise, locale)}
                          </AppText>
                          <Pressable
                            accessibilityLabel={t("workoutBuilder.exerciseMenuAria")}
                            onPress={() => setExerciseMenuTarget(builderExercise.tempId)}
                            className="size-7 items-center justify-center rounded-full"
                          >
                            <Ellipsis size={18} color={colors.mutedForeground} />
                          </Pressable>
                        </View>
                        <View className="flex-row flex-wrap items-center gap-2">
                          <View className="rounded-md bg-muted px-2 py-0.5">
                            <AppText variant="caption" color="mutedForeground">
                              {t(`muscleGroup.${builderExercise.exercise.primaryMuscleGroup}`)}
                            </AppText>
                          </View>
                          {builderExercise.unilateral && (
                            <View className="rounded-md bg-muted px-2 py-0.5">
                              <AppText variant="caption" color="mutedForeground">
                                {t("workoutBuilder.unilateralTag")}
                              </AppText>
                            </View>
                          )}
                          {builderExercise.restSeconds !== "" && (
                            <View className="flex-row items-center gap-1">
                              <Clock size={14} color={colors.mutedForeground} />
                              <AppText variant="caption" color="mutedForeground">
                                {t("workoutBuilder.restBadge", { value: restSecondsLabel(builderExercise.restSeconds, t) })}
                              </AppText>
                            </View>
                          )}
                        </View>
                        {builderExercise.exercise.laterality === "OPTIONAL" && (
                          <View className="flex-row items-center justify-between gap-3 py-1">
                            <View className="flex-1">
                              <AppText variant="bodySm" style={{ fontFamily: fontFamily.semibold }}>
                                {t("workoutBuilder.unilateralLabel")}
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
                      </View>

                      <View style={{ gap: 18 }}>
                        {builderExercise.sets.map((set, setIndex) => (
                          <View key={set.tempId} className="gap-1.5">
                            <View className="flex-row items-center" style={{ gap: SET_ROW_GAP }}>
                              <View
                                className="shrink-0 items-center justify-center rounded-full bg-muted"
                                style={{ width: SET_NUMBER_SIZE, height: SET_NUMBER_SIZE }}
                              >
                                <AppText variant="bodySm" style={{ fontFamily: fontFamily.semibold }}>
                                  {setLabel(builderExercise.sets, setIndex)}
                                </AppText>
                              </View>
                              <View className="flex-1">
                                <DropdownSelect
                                  value={set.technique}
                                  options={techniqueOptions}
                                  onSelect={(technique) => updateSet(builderExercise.tempId, set.tempId, { technique })}
                                  accessibilityLabel={t("workoutBuilder.techniqueSheetTitle")}
                                  compact
                                />
                              </View>
                              <Pressable
                                accessibilityLabel={t("workoutBuilder.removeSetAria")}
                                onPress={() => removeSet(builderExercise.tempId, set.tempId)}
                                hitSlop={6}
                                className="size-7 shrink-0 items-center justify-center rounded-full"
                              >
                                <Trash2 size={16} color={colors.mutedForeground} />
                              </Pressable>
                            </View>

                            <View className="flex-row items-center" style={{ gap: SET_ROW_GAP, marginTop: 6, paddingLeft: SET_CONTENT_INDENT }}>
                              <View className="flex-1 flex-row items-center gap-2">
                                {isDuration ? (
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
                                        style={[textStyles.bodyMd, { color: colors.foreground, width: 96 }]}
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
                                        style={[textStyles.bodyMd, { color: colors.foreground, width: 60 }]}
                                      />
                                    </View>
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
                                        style={[textStyles.bodyMd, { color: colors.foreground, width: 60 }]}
                                      />
                                    </View>
                                    <AppText variant="caption" color="mutedForeground">
                                      {t("workoutBuilder.repsUnit")}
                                    </AppText>
                                  </>
                                )}
                              </View>
                              <View className="size-8 shrink-0" />
                            </View>

                            {!isDuration && hasRangeError(set.repsMin, set.repsMax) && (
                              <AppText variant="caption" color="destructive" style={{ paddingLeft: SET_CONTENT_INDENT }}>
                                {t("workoutBuilder.repsRangeError")}
                              </AppText>
                            )}

                            {set.technique === "WARMUP" && (
                              <AppText variant="caption" color="mutedForeground" style={{ paddingLeft: SET_CONTENT_INDENT }}>
                                {t("workoutBuilder.warmupNote")}
                              </AppText>
                            )}
                          </View>
                        ))}
                      </View>

                      <View className="flex-row items-center" style={{ marginTop: 10 }}>
                        <Button label={t("workoutBuilder.addSet")} variant="ghost" size="sm" onPress={() => addSet(builderExercise.tempId)} />
                      </View>
                    </View>
                  );
                })}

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

      {exerciseMenuItem && (
        <BottomSheet open onOpenChange={(next) => !next && setExerciseMenuTarget(null)}>
          <AppText variant="headingMd">{getExerciseName(exerciseMenuItem.exercise, locale)}</AppText>
          {exerciseMenuIndex > 0 && (
            <Pressable onPress={() => handleMenuMove(-1)}>
              <AppText variant="bodyMd" style={{ fontFamily: fontFamily.semibold }}>
                {t("workoutBuilder.moveUp")}
              </AppText>
            </Pressable>
          )}
          {exerciseMenuIndex < exercises.length - 1 && (
            <Pressable onPress={() => handleMenuMove(1)}>
              <AppText variant="bodyMd" style={{ fontFamily: fontFamily.semibold }}>
                {t("workoutBuilder.moveDown")}
              </AppText>
            </Pressable>
          )}
          <Pressable onPress={handleMenuChange}>
            <AppText variant="bodyMd" style={{ fontFamily: fontFamily.semibold }}>
              {t("workoutBuilder.changeExercise")}
            </AppText>
          </Pressable>
          <Pressable onPress={handleMenuRemove}>
            <AppText variant="bodyMd" color="destructive" style={{ fontFamily: fontFamily.semibold }}>
              {t("workoutBuilder.removeExercise")}
            </AppText>
          </Pressable>
        </BottomSheet>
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
