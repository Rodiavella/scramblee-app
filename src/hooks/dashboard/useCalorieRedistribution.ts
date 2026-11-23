import { useQuery } from "@tanstack/react-query";
import {
  getActiveCalorieRedistribution,
  getCalorieRedistributionSuggestion,
} from "@/api/calorieRedistribution";

export function useCalorieRedistributionSuggestion(enabled: boolean) {
  return useQuery({
    queryKey: ["calorie-redistribution-suggestion"],
    queryFn: () => getCalorieRedistributionSuggestion(),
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
