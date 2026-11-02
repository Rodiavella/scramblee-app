import { useQuery } from "@tanstack/react-query";
import { getFoodLogsByRange } from "@/api/foodLogs";

export function useTodayFoodLogs(from: string, to: string, enabled: boolean) {
  return useQuery({
    queryKey: ["food-logs", from, to],
    queryFn: () => getFoodLogsByRange(from, to),
    enabled,
  });
}
