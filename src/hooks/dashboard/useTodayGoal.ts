import { useQuery } from "@tanstack/react-query";
import { getGoalByDate } from "@/api/userGoals";

export function useTodayGoal(dateOnly: string, from: string, to: string, enabled: boolean) {
  return useQuery({
    queryKey: ["goal-by-date", dateOnly],
    queryFn: () => getGoalByDate(from, to),
    enabled,
  });
}
