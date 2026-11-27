import type { TranslationKey } from "@/i18n/translate";

export type TapeField =
  | "neck"
  | "chest"
  | "shoulder"
  | "waist"
  | "abdomen"
  | "hip"
  | "rightArm"
  | "leftArm"
  | "rightForearm"
  | "leftForearm"
  | "rightThigh"
  | "leftThigh"
  | "rightCalf"
  | "leftCalf";

export const TAPE_TRUNK_FIELDS: TapeField[] = [
  "neck",
  "chest",
  "shoulder",
  "waist",
  "abdomen",
  "hip",
];
export const TAPE_LIMB_FIELDS: TapeField[] = [
  "rightArm",
  "leftArm",
  "rightForearm",
  "leftForearm",
  "rightThigh",
  "leftThigh",
  "rightCalf",
  "leftCalf",
];

export const TAPE_FIELD_LABEL_KEY: Record<TapeField, TranslationKey> = {
  neck: "tapeField.neck",
  chest: "tapeField.chest",
  shoulder: "tapeField.shoulder",
  waist: "tapeField.waist",
  abdomen: "tapeField.abdomen",
  hip: "tapeField.hip",
  rightArm: "tapeField.rightArm",
  leftArm: "tapeField.leftArm",
  rightForearm: "tapeField.rightForearm",
  leftForearm: "tapeField.leftForearm",
  rightThigh: "tapeField.rightThigh",
  leftThigh: "tapeField.leftThigh",
  rightCalf: "tapeField.rightCalf",
  leftCalf: "tapeField.leftCalf",
};

export const TAPE_FIELD_HINT_KEY: Record<TapeField, TranslationKey> = {
  neck: "tapeField.hints.neck",
  chest: "tapeField.hints.chest",
  shoulder: "tapeField.hints.shoulder",
  waist: "tapeField.hints.waist",
  abdomen: "tapeField.hints.abdomen",
  hip: "tapeField.hints.hip",
  rightArm: "tapeField.hints.rightArm",
  leftArm: "tapeField.hints.leftArm",
  rightForearm: "tapeField.hints.rightForearm",
  leftForearm: "tapeField.hints.leftForearm",
  rightThigh: "tapeField.hints.rightThigh",
  leftThigh: "tapeField.hints.leftThigh",
  rightCalf: "tapeField.hints.rightCalf",
  leftCalf: "tapeField.hints.leftCalf",
};
