import { router } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { WorkoutBuilderForm } from "@/components/activities/WorkoutBuilderForm";
import { createWorkout } from "@/api/workouts";
import { useLocale } from "@/i18n";
import { invalidateWorkoutQueries } from "@/lib/workout-query-keys";

export default function NewWorkoutScreen() {
  const queryClient = useQueryClient();
  const { t } = useLocale();

  const mutation = useMutation({
    mutationFn: createWorkout,
    onSuccess: () => {
      invalidateWorkoutQueries(queryClient);
      router.push("/exercicios");
    },
  });

  return (
    <WorkoutBuilderForm
      onSubmit={(payload) => mutation.mutate(payload)}
      isPending={mutation.isPending}
      error={mutation.error}
      submitLabel={t("workoutBuilder.createSubmitLabel")}
      backHref="/exercicios"
    />
  );
}
