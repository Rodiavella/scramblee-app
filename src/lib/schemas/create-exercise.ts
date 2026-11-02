import { z } from "zod";
import type { TranslationKey } from "@/i18n/translate";
import { MOVEMENT_PATTERN_OPTIONS, MUSCLE_SUB_REGION_OPTIONS } from "@/lib/workout-constants";
import type { MovementPattern, MuscleSubRegion } from "@/types/exercise";

const MUSCLE_SUB_REGION_VALUES = MUSCLE_SUB_REGION_OPTIONS.map(
  (option) => option.value,
) as [MuscleSubRegion, ...MuscleSubRegion[]];

const MOVEMENT_PATTERN_VALUES = MOVEMENT_PATTERN_OPTIONS.map(
  (option) => option.value,
) as [MovementPattern, ...MovementPattern[]];

export const EXERCISE_MEASUREMENT_TYPE_OPTIONS = [
  { value: "REPS_WEIGHT" },
  { value: "DURATION" },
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
    muscleSubRegion: z
      .union([z.enum(MUSCLE_SUB_REGION_VALUES), z.literal("")])
      .optional()
      .transform((value) => (value ? value : undefined)),
    measurementType: z.enum(["REPS_WEIGHT", "DURATION"]),
    movementPattern: z
      .union([z.enum(MOVEMENT_PATTERN_VALUES), z.literal("")])
      .optional()
      .transform((value) => (value ? value : undefined)),
    unilateral: z.boolean(),
  });
}

export type CreateExerciseFormInput = z.input<ReturnType<typeof createExerciseFormSchema>>;
export type CreateExerciseFormOutput = z.output<ReturnType<typeof createExerciseFormSchema>>;
