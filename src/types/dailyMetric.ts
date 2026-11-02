export type DayLogStatus = "COMPLETE" | "INCOMPLETE" | "NOT_LOGGED";

export type DailyMetric = {
  id: string | null;
  userId: string;
  date: string;
  steps: number | null;
  waterMl: number | null;
  logStatus: DayLogStatus;
};
