import type { BodyFatMethod } from "@/types/checkIn";

/** Ported from fitmate-frontend's lib/body-fat-method.ts — labels come
 * from i18n (onboarding.bodyFat.methodOptions.*), this just fixes the
 * option order. */
export const BODY_FAT_METHOD_OPTIONS: { value: BodyFatMethod }[] = [
  { value: "BIOIMPEDANCE" },
  { value: "SKINFOLD_CALIPER" },
  { value: "DEXA" },
  { value: "VISUAL_ESTIMATE" },
  { value: "OTHER" },
];
