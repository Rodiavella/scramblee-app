import { useQuery } from "@tanstack/react-query";
import { getWorkoutSessions } from "@/api/workoutSessions";

export function useWorkoutSessions(enabled: boolean) {
  return useQuery({
    queryKey: ["workout-sessions"],
    queryFn: getWorkoutSessions,
    enabled,
  });
}
