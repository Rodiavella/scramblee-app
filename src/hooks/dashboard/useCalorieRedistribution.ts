import type { QueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import {
  getActiveCalorieRedistribution,
  getCalorieRedistributionSuggestion,
} from "@/api/calorieRedistribution";
import { addDays, isSameDay, toDateOnlyString } from "@/lib/date-utils";

export function calorieRedistributionSuggestionQueryKey(date: string) {
  return ["calorie-redistribution-suggestion", date];
}

export function useCalorieRedistributionSuggestion(date: string, enabled: boolean) {
  return useQuery({
    queryKey: calorieRedistributionSuggestionQueryKey(date),
    queryFn: () => getCalorieRedistributionSuggestion(date),
    enabled,
  });
}

export function activeCalorieRedistributionQueryKey(date: string) {
  return ["calorie-redistribution-active", date];
}

export function useActiveCalorieRedistribution(date: string, enabled: boolean) {
  return useQuery({
    queryKey: activeCalorieRedistributionQueryKey(date),
    queryFn: () => getActiveCalorieRedistribution(date),
    enabled,
  });
}

// The suggestion/active redistribution shown on the Dashboard is always
// computed from "yesterday" relative to the real current date -- editing
// a food log on that exact day (adding, removing, moving between hours)
// can flip a deficit into a surplus (or vice-versa) or change the amount
// to redistribute, so the Dashboard's cached queries need to be
// invalidated whenever that happens, not just on pull-to-refresh.
export function invalidateCalorieRedistributionIfYesterday(
  queryClient: QueryClient,
  editedDay: Date,
) {
  const today = new Date();
  if (!isSameDay(editedDay, addDays(today, -1))) return;

  const todayDateOnly = toDateOnlyString(today);
  void queryClient.invalidateQueries({
    queryKey: calorieRedistributionSuggestionQueryKey(todayDateOnly),
  });
  void queryClient.invalidateQueries({
    queryKey: activeCalorieRedistributionQueryKey(todayDateOnly),
  });
}
