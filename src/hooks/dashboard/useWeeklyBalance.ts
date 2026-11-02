import { useQuery } from "@tanstack/react-query";
import { getWeeklyBalance } from "@/api/dashboard";

export function useWeeklyBalance(enabled: boolean) {
  return useQuery({
    queryKey: ["weekly-balance"],
    queryFn: getWeeklyBalance,
    enabled,
  });
}
