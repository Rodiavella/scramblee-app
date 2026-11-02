import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { WorkoutBuilderForm, workoutToBuilderExercises } from "@/components/activities/WorkoutBuilderForm";
import { ApiError } from "@/api/client";
import { deleteWorkout, getWorkout, updateWorkout, type CreateWorkoutPayload } from "@/api/workouts";
import { useLocale } from "@/i18n";
import { invalidateWorkoutQueries } from "@/lib/workout-query-keys";

export default function EditWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { t } = useLocale();

  const workoutQuery = useQuery({ queryKey: ["workout", id], queryFn: () => getWorkout(id) });

  const mutation = useMutation({
    mutationFn: (payload: CreateWorkoutPayload) => updateWorkout(id, payload),
    onSuccess: () => {
      invalidateWorkoutQueries(queryClient, id);
      router.push("/exercicios");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteWorkout(id),
    onSuccess: () => {
      invalidateWorkoutQueries(queryClient, id);
      router.push("/exercicios");
    },
  });

  if (workoutQuery.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText variant="bodySm" color="mutedForeground">
          {t("common.loading")}
        </AppText>
      </View>
    );
  }

  if (workoutQuery.error || !workoutQuery.data) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert" style={{ textAlign: "center" }}>
          {workoutQuery.error instanceof ApiError ? workoutQuery.error.message : t("workoutBuilder.loadError")}
        </AppText>
      </View>
    );
  }

  return (
    <WorkoutBuilderForm
      key={workoutQuery.data.id}
      initialName={workoutQuery.data.name}
      initialDaysOfWeek={workoutQuery.data.daysOfWeek}
      initialExercises={workoutToBuilderExercises(workoutQuery.data)}
      onSubmit={(payload) => mutation.mutate(payload)}
      isPending={mutation.isPending}
      error={mutation.error}
      submitLabel={t("workoutBuilder.editSubmitLabel")}
      backHref="/exercicios"
      onDelete={() => deleteMutation.mutate()}
      isDeleting={deleteMutation.isPending}
    />
  );
}
