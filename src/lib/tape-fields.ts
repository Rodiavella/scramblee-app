import type { TranslationKey } from "@/i18n/translate";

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
