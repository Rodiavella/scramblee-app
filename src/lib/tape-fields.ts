import type { TranslationKey } from "@/i18n/translate";

/** Ported from fitmate-frontend's lib/schemas/check-in.ts
 * ADVANCED_MEASUREMENT_FIELDS, trimmed to the 11 fields the weekly
 * check-in's and the post-onboarding measurements flow's "M3" screen
 * actually show (both exclude "shoulder" on the web too — it stays a
 * valid field on CheckIn/the API, just not asked here). */
export type TapeField =
  | "neck"
  | "chest"
  | "waist"
  | "abdomen"
  | "hip"
  | "rightArm"
  | "leftArm"
  | "rightThigh"
  | "leftThigh"
  | "rightCalf"
  | "leftCalf";

export const TAPE_TRUNK_FIELDS: TapeField[] = ["neck", "chest", "waist", "abdomen", "hip"];
export const TAPE_LIMB_FIELDS: TapeField[] = [
  "rightArm",
  "leftArm",
  "rightThigh",
  "leftThigh",
  "rightCalf",
  "leftCalf",
];

export const TAPE_FIELD_LABEL_KEY: Record<TapeField, TranslationKey> = {
  neck: "tapeField.neck",
  chest: "tapeField.chest",
  waist: "tapeField.waist",
  abdomen: "tapeField.abdomen",
  hip: "tapeField.hip",
  rightArm: "tapeField.rightArm",
  leftArm: "tapeField.leftArm",
  rightThigh: "tapeField.rightThigh",
  leftThigh: "tapeField.leftThigh",
  rightCalf: "tapeField.rightCalf",
  leftCalf: "tapeField.leftCalf",
};
