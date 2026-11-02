import { useQuery } from "@tanstack/react-query";
import { getWorkouts } from "@/api/workouts";

export function useWorkouts(enabled: boolean) {
  return useQuery({
    queryKey: ["workouts"],
    queryFn: getWorkouts,
    enabled,
  });
}
