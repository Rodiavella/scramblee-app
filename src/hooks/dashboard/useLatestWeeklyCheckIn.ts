import { useQuery } from "@tanstack/react-query";
import { getLatestWeeklyCheckIn } from "@/api/checkIns";

export function useLatestWeeklyCheckIn(enabled: boolean) {
  return useQuery({
    queryKey: ["weekly-check-in"],
    queryFn: getLatestWeeklyCheckIn,
    enabled,
  });
}
