import { useQuery } from "@tanstack/react-query";
import { getActivities } from "@/api/activities";

export function useActivities(enabled: boolean) {
  return useQuery({
    queryKey: ["activities"],
    queryFn: getActivities,
    enabled,
  });
}
