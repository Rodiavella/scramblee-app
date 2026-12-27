import { useEffect, useState } from "react";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Clock, Pencil, Plus, Search, Trash2, X } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { TextField } from "@/components/ui/TextField";
import { CreateExerciseForm } from "@/components/activities/CreateExerciseForm";
import { ListRowsSkeleton } from "@/components/skeletons/ListRowsSkeleton";
import { ApiError } from "@/api/client";
import { deleteExercise, searchExercises } from "@/api/exercises";
import { useLocale } from "@/i18n";
import { getExerciseName } from "@/lib/exercise-name";
import { consumeAlreadyInWorkoutIds, consumeExercisePickerSelection } from "@/lib/exercise-picker-bridge";
import { EQUIPMENT_OPTIONS, MUSCLE_GROUP_OPTIONS } from "@/lib/workout-constants";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { Equipment, Exercise, MuscleGroup } from "@/types/exercise";

type ActiveTab = "add" | "create";
type GroupFilter = "ALL" | "MINE" | MuscleGroup;
type EquipmentFilter = "ALL" | Equipment;

export default function ExercisePickerScreen() {
  const alreadyInWorkoutIds = consumeAlreadyInWorkoutIds();
  const { locale, t } = useLocale();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<ActiveTab>("add");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState<GroupFilter>("ALL");
  const [groupFilterSheetOpen, setGroupFilterSheetOpen] = useState(false);
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>("ALL");
  const [equipmentFilterSheetOpen, setEquipmentFilterSheetOpen] = useState(false);
  const [selected, setSelected] = useState<Exercise[]>([]);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [createPrefillKey, setCreatePrefillKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Exercise | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 200);
    return () => clearTimeout(timeout);
  }, [search]);

  const searchQuery = useQuery({
    queryKey: ["exercises-search", debouncedSearch, locale, groupFilter, equipmentFilter],
    queryFn: () =>
      searchExercises(
        debouncedSearch,
        locale,
        groupFilter !== "ALL" && groupFilter !== "MINE" ? groupFilter : undefined,
        groupFilter === "MINE",
        equipmentFilter !== "ALL" ? equipmentFilter : undefined,
      ),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteExercise(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["exercises-search"] });
      setDeleteTarget(null);
    },
  });

  const selectedIds = new Set(selected.map((e) => e.id));

  function toggleSelect(exercise: Exercise) {
    setSelected((list) =>
      list.some((item) => item.id === exercise.id)
        ? list.filter((item) => item.id !== exercise.id)
        : [...list, exercise],
    );
  }

  function goToCreate(name: string) {
    setSearch(name);
    setEditingExercise(null);
    setCreatePrefillKey((key) => key + 1);
    setActiveTab("create");
  }

  function handleExerciseCreated(exercise: Exercise) {
    void queryClient.invalidateQueries({ queryKey: ["exercises-search"] });
    setActiveTab("add");
    setEditingExercise(null);
    setSelected((list) => (list.some((item) => item.id === exercise.id) ? list : [...list, exercise]));
  }

  function handleClose() {
    router.back();
  }

  function handleConfirm() {
    if (selected.length === 0) return;
    consumeExercisePickerSelection(selected);
    router.back();
  }

  const groupFilterOptions = [
    { value: "ALL" as GroupFilter, label: t("exercisePicker.allGroups") },
    { value: "MINE" as GroupFilter, label: t("exercisePicker.mine") },
    ...MUSCLE_GROUP_OPTIONS.map((option) => ({ value: option.value as GroupFilter, label: t(`muscleGroup.${option.value}`) })),
  ];

  const equipmentFilterOptions = [
    { value: "ALL" as EquipmentFilter, label: t("exercisePicker.allEquipment") },
    ...EQUIPMENT_OPTIONS.map((option) => ({ value: option.value as EquipmentFilter, label: t(`equipment.${option.value}`) })),
  ];

  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top + 12 }} className="flex-row items-center gap-3 px-4 pb-3">
        <Pressable accessibilityLabel={t("common.close")} onPress={handleClose}>
          <X size={20} color={colors.foreground} />
        </Pressable>
        <AppText variant="headingMd">{t("exercisePicker.title")}</AppText>
      </View>

      <View className="flex-row border-b border-border px-4">
        {([
          { value: "add" as ActiveTab, label: t("exercisePicker.addTab"), icon: Search },
          { value: "create" as ActiveTab, label: t("exercisePicker.createTab"), icon: Plus },
        ]).map(({ value, label, icon: Icon }) => {
          const active = activeTab === value;
          return (
            <Pressable
              key={value}
              onPress={() => setActiveTab(value)}
              className="flex-1 items-center gap-1 border-b-2 py-2"
              style={{ borderColor: active ? colors.primary : "transparent" }}
            >
              <Icon size={18} color={active ? colors.primary : colors.mutedForeground} />
              <AppText
                variant="caption"
                style={{ color: active ? colors.primary : colors.mutedForeground, fontFamily: active ? fontFamily.bold : fontFamily.regular }}
              >
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-3 px-4 pt-4 pb-6">
        <View style={{ display: activeTab === "add" ? "flex" : "none" }} className="gap-3">
          <TextField
            placeholder={t("exercisePicker.searchPlaceholder")}
            autoFocus={activeTab === "add"}
            value={search}
            onChangeText={setSearch}
          />

          <View className="flex-row gap-2">
            <Pressable
              onPress={() => setGroupFilterSheetOpen(true)}
              className="min-w-0 flex-1 flex-row items-center justify-between gap-1 rounded-md border border-input px-3 py-2.5"
            >
              <AppText variant="bodyMd" numberOfLines={1} style={{ flexShrink: 1 }}>
                {groupFilterOptions.find((o) => o.value === groupFilter)?.label}
              </AppText>
              <ChevronDown size={16} color={colors.mutedForeground} />
            </Pressable>
            <Pressable
              onPress={() => setEquipmentFilterSheetOpen(true)}
              className="min-w-0 flex-1 flex-row items-center justify-between gap-1 rounded-md border border-input px-3 py-2.5"
            >
              <AppText variant="bodyMd" numberOfLines={1} style={{ flexShrink: 1 }}>
                {equipmentFilterOptions.find((o) => o.value === equipmentFilter)?.label}
              </AppText>
              <ChevronDown size={16} color={colors.mutedForeground} />
            </Pressable>
          </View>

          {searchQuery.isLoading && (
            <ListRowsSkeleton count={6} leadingCircle showTag />
          )}
          {searchQuery.error && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {searchQuery.error instanceof ApiError ? searchQuery.error.message : t("exercisePicker.searchError")}
            </AppText>
          )}
          {!searchQuery.isLoading && searchQuery.data?.length === 0 && (
            <View className="gap-2">
              <AppText variant="bodySm" color="mutedForeground">
                {t("exercisePicker.empty")}
              </AppText>
              <Button
                label={t("exercisePicker.createWithName", { name: debouncedSearch })}
                variant="ghost"
                className="self-start"
                onPress={() => goToCreate(debouncedSearch)}
              />
            </View>
          )}

          {searchQuery.data?.map((exercise) => {
            const checked = selectedIds.has(exercise.id);
            const inWorkout = alreadyInWorkoutIds.includes(exercise.id);
            return (
              <View key={exercise.id} className="flex-row items-center gap-3 border-b border-border py-2.5">
                <Pressable onPress={() => toggleSelect(exercise)} className="min-w-0 flex-1 flex-row items-center gap-3">
                  <View
                    className="size-6 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: checked ? colors.primary : "transparent",
                      borderWidth: checked ? 0 : 1,
                      borderColor: colors.border,
                    }}
                  >
                    {checked && <Check size={14} color={colors.background} />}
                  </View>
                  <View className="min-w-0 flex-1 gap-0.5">
                    <AppText variant="bodyMd" numberOfLines={1}>
                      {getExerciseName(exercise, locale)}
                    </AppText>
                    <View className="flex-row flex-wrap items-center gap-1.5">
                      <View className="rounded-full bg-muted px-2 py-0.5">
                        <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
                          {t(`muscleGroup.${exercise.primaryMuscleGroup}`)}
                        </AppText>
                      </View>
                      {exercise.source === "CUSTOM" && (
                        <View className="rounded-full bg-muted px-2 py-0.5">
                          <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
                            {t("exercisePicker.customTag")}
                          </AppText>
                        </View>
                      )}
                      {exercise.measurementType === "DURATION" && (
                        <View className="flex-row items-center gap-0.5">
                          <Clock size={10} color={colors.mutedForeground} />
                          <AppText variant="caption" color="mutedForeground">
                            {t("exercisePicker.timed")}
                          </AppText>
                        </View>
                      )}
                      {inWorkout && (
                        <View className="rounded-full bg-muted px-2 py-0.5">
                          <AppText variant="caption" color="mutedForeground" style={{ fontFamily: fontFamily.bold }}>
                            {t("exercisePicker.alreadyInWorkout")}
                          </AppText>
                        </View>
                      )}
                    </View>
                  </View>
                </Pressable>
                {exercise.source === "CUSTOM" && (
                  <View className="flex-row shrink-0 items-center gap-1">
                    <Pressable
                      accessibilityLabel={t("common.edit")}
                      onPress={() => {
                        setEditingExercise(exercise);
                        setActiveTab("create");
                      }}
                      className="size-8 items-center justify-center"
                    >
                      <Pencil size={16} color={colors.mutedForeground} />
                    </Pressable>
                    <Pressable
                      accessibilityLabel={t("common.delete")}
                      onPress={() => setDeleteTarget(exercise)}
                      className="size-8 items-center justify-center"
                    >
                      <Trash2 size={16} color={colors.mutedForeground} />
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <View style={{ display: activeTab === "create" ? "flex" : "none" }}>
          <CreateExerciseForm
            key={editingExercise?.id ?? `new-${createPrefillKey}`}
            initialName={search}
            editingExercise={editingExercise ?? undefined}
            onCreated={handleExerciseCreated}
            onCancel={() => {
              setEditingExercise(null);
              setActiveTab("add");
            }}
          />
        </View>
      </ScrollView>

      {activeTab === "add" && (
        <View style={{ paddingBottom: insets.bottom + 16 }} className="bg-background px-4 pt-2">
          <Button
            label={selected.length > 0 ? t("exercisePicker.addCount", { count: String(selected.length) }) : t("exercisePicker.selectExercises")}
            disabled={selected.length === 0}
            onPress={handleConfirm}
          />
        </View>
      )}

      <OptionListSheet
        open={groupFilterSheetOpen}
        onOpenChange={setGroupFilterSheetOpen}
        options={groupFilterOptions}
        value={groupFilter}
        onSelect={setGroupFilter}
      />

      <OptionListSheet
        open={equipmentFilterSheetOpen}
        onOpenChange={setEquipmentFilterSheetOpen}
        options={equipmentFilterOptions}
        value={equipmentFilter}
        onSelect={setEquipmentFilter}
      />

      <ConfirmDialog
        open={deleteTarget != null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t("exercisePicker.deleteDialogTitle")}
        description={
          deleteMutation.error instanceof ApiError
            ? deleteMutation.error.message
            : t("exercisePicker.deleteDialogDescription")
        }
        confirmLabel={t("common.delete")}
        confirmDisabled={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </View>
  );
}
