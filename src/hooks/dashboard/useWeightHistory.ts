import { useQuery } from "@tanstack/react-query";
import { getCheckIns } from "@/api/checkIns";
import { getUserGoals } from "@/api/userGoals";

export const CHECK_INS_QUERY_KEY = ["check-ins"] as const;
export const USER_GOALS_QUERY_KEY = ["user-goals"] as const;

export function useCheckIns(enabled: boolean) {
  return useQuery({ queryKey: CHECK_INS_QUERY_KEY, queryFn: getCheckIns, enabled });
}

export function useUserGoals(enabled: boolean) {
  return useQuery({ queryKey: USER_GOALS_QUERY_KEY, queryFn: getUserGoals, enabled });
}
