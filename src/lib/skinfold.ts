import type { BodyFatFormula, SkinfoldFormula } from "@/types/checkIn";
import type { Sex } from "@/types/user";

/** Ported verbatim from fitmate-frontend's lib/schemas/check-in.ts. */

export const SEVEN_SITE_SKINFOLD_FIELDS = [
  "chestSkinfold",
  "midaxillarySkinfold",
  "tricepsSkinfold",
  "subscapularSkinfold",
  "abdominalSkinfold",
  "suprailiacSkinfold",
  "thighSkinfold",
] as const;

export type SkinfoldField = (typeof SEVEN_SITE_SKINFOLD_FIELDS)[number];

export function threeSiteSkinfoldFields(sex: Sex): SkinfoldField[] {
  return sex === "MALE"
    ? ["chestSkinfold", "abdominalSkinfold", "thighSkinfold"]
    : ["tricepsSkinfold", "suprailiacSkinfold", "thighSkinfold"];
}

export function skinfoldFieldsForFormula(formula: BodyFatFormula, sex: Sex): SkinfoldField[] {
  if (formula === "SKINFOLD_7_SITE") return [...SEVEN_SITE_SKINFOLD_FIELDS];
  if (formula === "SKINFOLD_3_SITE") return threeSiteSkinfoldFields(sex);
  return [];
}

export const SKINFOLD_PROTOCOL_OPTIONS: { value: SkinfoldFormula }[] = [
  { value: "SKINFOLD_3_SITE" },
  { value: "SKINFOLD_7_SITE" },
];

export const SKINFOLD_MIN = 2;
export const SKINFOLD_MAX = 80;
