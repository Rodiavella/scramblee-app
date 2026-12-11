import type { ActivityType } from "@/types/activity";

export const ACTIVITY_TYPE_OPTIONS: { value: ActivityType }[] = [
  { value: "RUNNING" },
  { value: "CYCLING" },
  { value: "SWIMMING" },
  { value: "STAIRS" },
  { value: "CLIMBING" },
  { value: "PILATES" },
  { value: "YOGA" },
  { value: "OTHER" },
];

export type ActivityMeasurement = "distance" | "floors" | "none";

export const ACTIVITY_MEASUREMENT_BY_TYPE: Record<ActivityType, ActivityMeasurement> = {
  RUNNING: "distance",
  CYCLING: "distance",
  SWIMMING: "distance",
  STAIRS: "floors",
  CLIMBING: "none",
  PILATES: "none",
  YOGA: "none",
  OTHER: "distance",
};
