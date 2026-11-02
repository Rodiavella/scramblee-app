import type { QueryClient } from "@tanstack/react-query";
import type { WorkoutSessionSummary } from "@/types/workoutSession";

export function invalidateWorkoutQueries(queryClient: QueryClient, workoutId?: string) {
  void queryClient.invalidateQueries({ queryKey: ["workouts"] });
  void queryClient.invalidateQueries({ queryKey: ["workout-volume-report"] });
  if (workoutId) {
    void queryClient.invalidateQueries({ queryKey: ["workout", workoutId] });
  }
}

export function invalidateWorkoutSessionQueries(queryClient: QueryClient, sessionId?: string) {
  void queryClient.invalidateQueries({ queryKey: ["workout-sessions"] });
  void queryClient.invalidateQueries({ queryKey: ["daily-expenditure"] });
  void queryClient.invalidateQueries({ queryKey: ["workout-volume-report"] });
  if (sessionId) {
    void queryClient.invalidateQueries({ queryKey: ["workout-session", sessionId] });
  }
}

export function setActiveWorkoutSessionCache(
  queryClient: QueryClient,
  session: WorkoutSessionSummary | null,
) {
  queryClient.setQueryData(["workout-sessions", "active"], session);
}
