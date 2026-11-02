import { useQuery } from "@tanstack/react-query";
import { getLatestCheckIn } from "@/api/checkIns";

export function useLatestCheckIn(enabled: boolean) {
  return useQuery({
    queryKey: ["latest-check-in"],
    queryFn: getLatestCheckIn,
    enabled,
  });
}
