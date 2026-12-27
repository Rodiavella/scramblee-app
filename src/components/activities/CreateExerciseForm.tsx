import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { MultiSelectSheet } from "@/components/ui/MultiSelectSheet";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/api/client";
import { createExercise, updateExercise } from "@/api/exercises";
import { useLocale } from "@/i18n";
import { getExerciseBaseName } from "@/lib/exercise-name";
import {
  createExerciseFormSchema,
  EXERCISE_LATERALITY_OPTIONS,
  EXERCISE_MEASUREMENT_TYPE_OPTIONS,
  type CreateExerciseFormInput,
  type CreateExerciseFormOutput,
} from "@/lib/schemas/create-exercise";
import { EQUIPMENT_OPTIONS, MOVEMENT_PATTERN_OPTIONS, MUSCLE_GROUP_OPTIONS, MUSCLE_SUB_REGION_OPTIONS } from "@/lib/workout-constants";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Exercise, MovementPattern, MuscleGroup, MuscleSubRegion } from "@/types/exercise";

type CreateExerciseFormProps = {
  initialName: string;
  editingExercise?: Exercise;
  onCreated: (exercise: Exercise) => void;
  onCancel: () => void;
};

export function CreateExerciseForm({ initialName, editingExercise, onCreated, onCancel }: CreateExerciseFormProps) {
  const { locale, t } = useLocale();
  const form = useForm<CreateExerciseFormInput, unknown, CreateExerciseFormOutput>({
    resolver: zodResolver(createExerciseFormSchema(t)),
    defaultValues: {
      name: editingExercise ? getExerciseBaseName(editingExercise, locale) : initialName,
      equipment: editingExercise?.equipment ?? "",
      primaryMuscleGroup: editingExercise?.primaryMuscleGroup ?? "CHEST",
      muscleSubRegion: editingExercise?.muscleSubRegion ?? "",
      measurementType: editingExercise?.measurementType ?? "REPS_WEIGHT",
      movementPattern: editingExercise?.movementPattern ?? "",
      laterality: editingExercise?.laterality ?? "BILATERAL",
    },
  });

  const [secondaryMuscleGroups, setSecondaryMuscleGroups] = useState<string[]>(
    editingExercise?.secondaryMuscleGroups ?? [],
  );
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [groupSheetOpen, setGroupSheetOpen] = useState(false);
  const [equipmentSheetOpen, setEquipmentSheetOpen] = useState(false);
  const [subRegionSheetOpen, setSubRegionSheetOpen] = useState(false);
  const [movementSheetOpen, setMovementSheetOpen] = useState(false);
  const [secondarySheetOpen, setSecondarySheetOpen] = useState(false);

  const mutation = useMutation({
    mutationFn: (data: CreateExerciseFormOutput) =>
      editingExercise
        ? updateExercise(editingExercise.id, { ...data, secondaryMuscleGroups: secondaryMuscleGroups as MuscleGroup[] })
        : createExercise({ ...data, locale, secondaryMuscleGroups: secondaryMuscleGroups as MuscleGroup[] }),
    onSuccess: onCreated,
  });

  const selectedGroup = form.watch("primaryMuscleGroup");
  const measurementType = form.watch("measurementType");
  const laterality = form.watch("laterality");
  const movementPattern = form.watch("movementPattern");
  const muscleSubRegion = form.watch("muscleSubRegion");
  const equipment = form.watch("equipment");
  const equipmentError = form.formState.errors.equipment?.message;
  const subRegionOptions = MUSCLE_SUB_REGION_OPTIONS.filter((option) => option.parent === selectedGroup);
  const secondaryOptions = MUSCLE_GROUP_OPTIONS.filter((option) => option.value !== selectedGroup).map((option) => ({
    value: option.value,
    label: t(`muscleGroup.${option.value}`),
  }));

  return (
    <View className="gap-4">
      <AppText variant="bodySm" color="mutedForeground">
        {t("createExercise.disclaimer")}
      </AppText>

      {mutation.error && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {mutation.error instanceof ApiError ? mutation.error.message : t("createExercise.genericError")}
        </AppText>
      )}

      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            label={t("createExercise.nameLabel")}
            autoFocus
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
          />
        )}
      />

      <View className="gap-1.5">
        <AppText variant="label">{t("createExercise.equipmentLabel")}</AppText>
        <Pressable
          onPress={() => setEquipmentSheetOpen(true)}
          className="flex-row items-center justify-between rounded-md border px-3 py-2.5"
          style={{ borderColor: equipmentError ? colors.destructive : colors.input }}
        >
          <AppText variant="bodyMd" color={equipment ? undefined : "mutedForeground"}>
            {equipment ? t(`equipment.${equipment}`) : t("common.selectPlaceholder")}
          </AppText>
          <ChevronDown size={16} color={colors.mutedForeground} />
        </Pressable>
        {equipmentError && (
          <AppText variant="caption" color="destructive">
            {equipmentError}
          </AppText>
        )}
      </View>

      <View className="gap-1.5">
        <AppText variant="label">{t("createExercise.measurementTypeLabel")}</AppText>
        <Controller
          control={form.control}
          name="measurementType"
          render={({ field }) => (
            <View className="flex-row gap-2">
              {EXERCISE_MEASUREMENT_TYPE_OPTIONS.map((option) => {
                const active = field.value === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => field.onChange(option.value)}
                    className="flex-1 items-center rounded-full py-2"
                    style={{ backgroundColor: active ? colors.foreground : colors.muted }}
                  >
                    <AppText
                      variant="label"
                      style={{ fontFamily: fontFamily.bold, color: active ? colors.background : colors.foreground }}
                    >
                      {t(option.value === "REPS_WEIGHT" ? "createExercise.measurementTypeRepsWeight" : "createExercise.measurementTypeDuration")}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
        <AppText variant="caption" color="mutedForeground">
          {measurementType === "DURATION"
            ? t("createExercise.measurementTypeDurationHint")
            : t("createExercise.measurementTypeRepsWeightHint")}
        </AppText>
      </View>

      <View className="gap-1.5">
        <AppText variant="label">{t("createExercise.muscleGroupLabel")}</AppText>
        <Pressable
          onPress={() => setGroupSheetOpen(true)}
          className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5"
        >
          <AppText variant="bodyMd">{t(`muscleGroup.${selectedGroup}`)}</AppText>
          <ChevronDown size={16} color={colors.mutedForeground} />
        </Pressable>
      </View>

      {subRegionOptions.length > 0 && (
        <View className="gap-1.5">
          <AppText variant="label">{t("createExercise.subRegionLabel")}</AppText>
          <Pressable
            onPress={() => setSubRegionSheetOpen(true)}
            className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5"
          >
            <AppText variant="bodyMd">
              {muscleSubRegion ? t(`muscleSubRegion.${muscleSubRegion}`) : t("createExercise.noSubRegion")}
            </AppText>
            <ChevronDown size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>
      )}

      <View className="gap-1.5">
        <AppText variant="label">{t("createExercise.secondaryMusclesLabel")}</AppText>
        <Pressable
          onPress={() => setSecondarySheetOpen(true)}
          className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5"
        >
          <AppText variant="bodyMd" numberOfLines={1} className="min-w-0 flex-1">
            {secondaryMuscleGroups.length > 0
              ? secondaryMuscleGroups.map((group) => t(`muscleGroup.${group as MuscleGroup}`)).join(", ")
              : t("createExercise.secondaryMusclesPlaceholder")}
          </AppText>
          <ChevronDown size={16} color={colors.mutedForeground} />
        </Pressable>
        <AppText variant="caption" color="mutedForeground">
          {t("createExercise.secondaryMusclesHint")}
        </AppText>
      </View>

      <View className="gap-1.5">
        <AppText variant="label">{t("createExercise.lateralityLabel")}</AppText>
        <Controller
          control={form.control}
          name="laterality"
          render={({ field }) => (
            <View className="flex-row gap-2">
              {EXERCISE_LATERALITY_OPTIONS.map((option) => {
                const active = field.value === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => field.onChange(option.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    className="flex-1 items-center rounded-full py-2"
                    style={{ backgroundColor: active ? colors.foreground : colors.muted }}
                  >
                    <AppText
                      variant="label"
                      style={{ fontFamily: fontFamily.bold, color: active ? colors.background : colors.foreground }}
                    >
                      {t(`createExercise.laterality.${option.value}`)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
        <AppText variant="caption" color="mutedForeground">
          {t(`createExercise.lateralityHint.${laterality}`)}
        </AppText>
      </View>

      <Pressable onPress={() => setShowMoreDetails((value) => !value)} className="flex-row items-center gap-1.5 self-start">
        {showMoreDetails ? (
          <ChevronUp size={16} color={colors.foreground} />
        ) : (
          <ChevronDown size={16} color={colors.foreground} />
        )}
        <AppText variant="label">{t("createExercise.moreDetails")}</AppText>
      </Pressable>

      {showMoreDetails && (
        <View className="gap-1.5">
          <AppText variant="label">{t("createExercise.movementPatternLabel")}</AppText>
          <Pressable
            onPress={() => setMovementSheetOpen(true)}
            className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5"
          >
            <AppText variant="bodyMd">
              {movementPattern ? t(`movementPattern.${movementPattern}`) : t("common.selectPlaceholder")}
            </AppText>
            <ChevronDown size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>
      )}

      <AppText variant="caption" color="mutedForeground">
        {t("createExercise.onlyYouSeeNote")}
      </AppText>

      <View className="flex-row gap-2">
        <Button label={t("createExercise.cancel")} variant="secondary" className="flex-1" onPress={onCancel} />
        <Button
          label={mutation.isPending ? t("createExercise.creating") : editingExercise ? t("createExercise.save") : t("createExercise.create")}
          className="flex-1"
          disabled={mutation.isPending}
          onPress={() => void form.handleSubmit((data) => mutation.mutate(data))()}
        />
      </View>

      <OptionListSheet
        open={groupSheetOpen}
        onOpenChange={setGroupSheetOpen}
        options={MUSCLE_GROUP_OPTIONS.map((option) => ({ value: option.value, label: t(`muscleGroup.${option.value}`) }))}
        value={selectedGroup}
        onSelect={(value: MuscleGroup) => {
          form.setValue("primaryMuscleGroup", value);
          form.setValue("muscleSubRegion", "");
          setSecondaryMuscleGroups((list) => list.filter((item) => item !== value));
        }}
      />

      <OptionListSheet
        open={subRegionSheetOpen}
        onOpenChange={setSubRegionSheetOpen}
        options={[
          { value: "", label: t("createExercise.noSubRegion") },
          ...subRegionOptions.map((option) => ({ value: option.value, label: t(`muscleSubRegion.${option.value}`) })),
        ]}
        value={muscleSubRegion ?? ""}
        onSelect={(value: MuscleSubRegion | "") => form.setValue("muscleSubRegion", value)}
      />

      <OptionListSheet
        open={equipmentSheetOpen}
        onOpenChange={setEquipmentSheetOpen}
        options={EQUIPMENT_OPTIONS.map((option) => ({ value: option.value, label: t(`equipment.${option.value}`) }))}
        value={equipment ?? ""}
        onSelect={(value) => form.setValue("equipment", value, { shouldValidate: true })}
      />

      <OptionListSheet
        open={movementSheetOpen}
        onOpenChange={setMovementSheetOpen}
        options={MOVEMENT_PATTERN_OPTIONS.map((option) => ({ value: option.value, label: t(`movementPattern.${option.value}`) }))}
        value={movementPattern ?? ""}
        onSelect={(value) => form.setValue("movementPattern", value as MovementPattern)}
      />

      <MultiSelectSheet
        open={secondarySheetOpen}
        onOpenChange={setSecondarySheetOpen}
        options={secondaryOptions}
        selected={secondaryMuscleGroups}
        onChange={setSecondaryMuscleGroups}
        doneLabel={t("createExercise.multiSelectDone", { count: String(secondaryMuscleGroups.length) })}
      />
    </View>
  );
}
