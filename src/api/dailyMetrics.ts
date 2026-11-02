import type { DailyMetric } from "@/types/dailyMetric";
import { apiClient } from "./client";

export function getDailyMetricByDate(date: string) {
  const params = new URLSearchParams({ date });
  return apiClient.get<DailyMetric>(`/daily-metrics?${params.toString()}`);
}

export function addWater(amountMl: number, date: string) {
  return apiClient.post<DailyMetric>("/daily-metrics/water", {
    amountMl,
    date,
  });
}

export function setSteps(steps: number, date: string) {
  return apiClient.post<DailyMetric>("/daily-metrics/steps", {
    steps,
    date,
  });
}
