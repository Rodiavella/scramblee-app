export type MuscleGroup =
  | "CHEST"
  | "BACK"
  | "SHOULDERS"
  | "BICEPS"
  | "TRICEPS"
  | "LEGS"
  | "GLUTES"
  | "CORE"
  | "CALVES"
  | "TRAPS"
  | "FOREARMS"
  | "FULL_BODY";

export type MovementPattern =
  | "SQUAT"
  | "HINGE"
  | "LUNGE"
  | "PUSH_HORIZONTAL"
  | "PUSH_VERTICAL"
  | "PULL_HORIZONTAL"
  | "PULL_VERTICAL"
  | "CARRY"
  | "ROTATION"
  | "ISOLATION"
  | "OTHER";

export type SetTechnique =
  | "WARMUP"
  | "STANDARD"
  | "DROP_SET"
  | "REST_PAUSE"
  | "MYO_REPS"
  | "CLUSTER";

export type ExerciseSource = "CATALOG" | "CUSTOM";

export type Equipment =
  | "BARBELL"
  | "DUMBBELL"
  | "MACHINE"
  | "ASSISTED_MACHINE"
  | "SMITH_MACHINE"
  | "CABLE"
  | "BODYWEIGHT"
  | "KETTLEBELL"
  | "OTHER";

export type ExerciseLaterality = "BILATERAL" | "UNILATERAL" | "OPTIONAL";

export type SetSide = "BOTH" | "LEFT" | "RIGHT";

export type MuscleSubRegion =
  | "CHEST_UPPER"
  | "CHEST_MID"
  | "CHEST_LOWER"
  | "BACK_LATS"
  | "BACK_MID"
  | "BACK_LOWER"
  | "SHOULDERS_ANTERIOR"
  | "SHOULDERS_LATERAL"
  | "SHOULDERS_POSTERIOR"
  | "LEGS_QUADRICEPS"
  | "LEGS_HAMSTRINGS"
  | "LEGS_ADDUCTORS"
  | "GLUTES_MAX"
  | "GLUTES_MEDIUS"
  | "CORE_UPPER"
  | "CORE_LOWER"
  | "CORE_OBLIQUES"
  | "CALVES_GASTROCNEMIUS"
  | "CALVES_SOLEUS";

export type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export type ExerciseMeasurementType = "REPS_WEIGHT" | "DURATION";

export type ExerciseTranslation = {
  id: string;
  exerciseId: string;
  locale: "PT" | "EN";
  name: string;
  isPrimary: boolean;
};

export type Exercise = {
  id: string;
  translations: ExerciseTranslation[];
  primaryMuscleGroup: MuscleGroup;
  secondaryMuscleGroups: MuscleGroup[];
  movementPattern: MovementPattern | null;
  muscleSubRegion: MuscleSubRegion | null;
  laterality: ExerciseLaterality;
  measurementType: ExerciseMeasurementType;
  equipment: Equipment | null;
  source: ExerciseSource;
  createdByUserId: string | null;
};

export type ExerciseLastPerformance =
  | {
      measurementType: "REPS_WEIGHT";
      weight: number;
      reps: number;
      date: string;
      recordSet: { weight: number; reps: number } | null;
    }
  | { measurementType: "DURATION"; durationSec: number; date: string; maxDurationSec: number };
