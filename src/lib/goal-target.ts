import type { GoalTargetType } from "@/types/goal";

/** Ported from fitmate-frontend's profile-wizard.tsx — the pace screen's
 * "alvo" (target) sub-flow helpers. Metric-only; callers convert to/from
 * the display unit at the UI boundary, same convention as lib/units.ts. */

export const MIN_HEALTHY_BMI = 18.5;

export function minHealthyWeightKg(heightCm: number): number {
  const heightM = heightCm / 100;
  return MIN_HEALTHY_BMI * heightM * heightM;
}

/** Equivalent target weight for a body-fat-% target, assuming lean mass
 * stays constant. */
export function targetBodyFatEquivalentWeightKg(
  currentWeightKg: number,
  currentBodyFatPercent: number,
  targetBodyFatPercent: number,
): number {
  const leanMassKg = currentWeightKg * (1 - currentBodyFatPercent / 100);
  return leanMassKg / (1 - targetBodyFatPercent / 100);
}

export function durationWeeksFromMonths(months: number): number {
  return (months * 365.25) / 12 / 7;
}

export type TargetFields =
  | { targetType: "WEIGHT"; targetWeightKg: number }
  | { targetType: "BODY_FAT"; targetBodyFatPercent: number }
  | { targetType: "DURATION"; targetDurationMonths: number }
  | { targetType: "NONE" };

export function targetFields(
  type: GoalTargetType,
  weightKg: number | null,
  bodyFatPercent: number | null,
  durationMonths: number | null,
): TargetFields {
  if (type === "WEIGHT" && weightKg != null) return { targetType: "WEIGHT", targetWeightKg: weightKg };
  if (type === "BODY_FAT" && bodyFatPercent != null) {
    return { targetType: "BODY_FAT", targetBodyFatPercent: bodyFatPercent };
  }
  if (type === "DURATION" && durationMonths != null) {
    return { targetType: "DURATION", targetDurationMonths: durationMonths };
  }
  return { targetType: "NONE" };
}
