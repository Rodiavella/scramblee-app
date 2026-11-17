import type { BodyFatMethod } from "@/types/checkIn";

export const BODY_FAT_METHOD_OPTIONS: { value: BodyFatMethod }[] = [
  { value: "BIOIMPEDANCE" },
  { value: "SKINFOLD_CALIPER" },
  { value: "DEXA" },
  { value: "VISUAL_ESTIMATE" },
  { value: "OTHER" },
];
