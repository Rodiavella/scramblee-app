import { useQuery } from "@tanstack/react-query";
import { getDailyMetricByDate } from "@/api/dailyMetrics";

export function dailyMetricQueryKey(dateOnly: string) {
  return ["daily-metric", dateOnly] as const;
}

export function useTodayDailyMetric(dateOnly: string, enabled: boolean) {
  return useQuery({
    queryKey: dailyMetricQueryKey(dateOnly),
    queryFn: () => getDailyMetricByDate(dateOnly),
    enabled,
  });
}
