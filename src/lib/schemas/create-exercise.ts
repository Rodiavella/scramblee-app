import { z } from "zod";
import type { TranslationKey } from "@/i18n/translate";
import { EQUIPMENT_OPTIONS, MOVEMENT_PATTERN_OPTIONS, MUSCLE_SUB_REGION_OPTIONS } from "@/lib/workout-constants";
import type { Equipment, MovementPattern, MuscleSubRegion } from "@/types/exercise";

const MUSCLE_SUB_REGION_VALUES = MUSCLE_SUB_REGION_OPTIONS.map(
  (option) => option.value,
) as [MuscleSubRegion, ...MuscleSubRegion[]];

const EQUIPMENT_VALUES = EQUIPMENT_OPTIONS.map((option) => option.value) as [Equipment, ...Equipment[]];

const MOVEMENT_PATTERN_VALUES = MOVEMENT_PATTERN_OPTIONS.map(
  (option) => option.value,
) as [MovementPattern, ...MovementPattern[]];

export const EXERCISE_MEASUREMENT_TYPE_OPTIONS = [
  { value: "REPS_WEIGHT" },
  { value: "DURATION" },
] as const;

export const EXERCISE_LATERALITY_OPTIONS = [
  { value: "BILATERAL" },
  { value: "UNILATERAL" },
  { value: "OPTIONAL" },
] as const;

export function createExerciseFormSchema(t: (key: TranslationKey) => string) {
  return z.object({
    name: z.string().min(1, t("createExercise.schema.requireName")),
    primaryMuscleGroup: z.enum([
      "CHEST",
      "BACK",
      "SHOULDERS",
      "BICEPS",
      "TRICEPS",
      "LEGS",
      "GLUTES",
      "CORE",
      "CALVES",
      "TRAPS",
      "FOREARMS",
      "FULL_BODY",
    ]),
    equipment: z
      .union([z.enum(EQUIPMENT_VALUES), z.literal("")])
      .refine((value) => value !== "", t("createExercise.schema.requireEquipment"))
      .transform((value) => value as Equipment),
    muscleSubRegion: z
      .union([z.enum(MUSCLE_SUB_REGION_VALUES), z.literal("")])
      .optional()
      .transform((value) => (value ? value : undefined)),
    measurementType: z.enum(["REPS_WEIGHT", "DURATION"]),
    movementPattern: z
      .union([z.enum(MOVEMENT_PATTERN_VALUES), z.literal("")])
      .optional()
      .transform((value) => (value ? value : undefined)),
    laterality: z.enum(["BILATERAL", "UNILATERAL", "OPTIONAL"]),
  });
}

export type CreateExerciseFormInput = z.input<ReturnType<typeof createExerciseFormSchema>>;
export type CreateExerciseFormOutput = z.output<ReturnType<typeof createExerciseFormSchema>>;
