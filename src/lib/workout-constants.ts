import type { DayOfWeek, Equipment, MovementPattern, MuscleGroup, MuscleSubRegion, SetTechnique } from "@/types/exercise";

export const SET_TECHNIQUE_OPTIONS: { value: SetTechnique }[] = [
  { value: "WARMUP" },
  { value: "STANDARD" },
  { value: "DROP_SET" },
  { value: "REST_PAUSE" },
  { value: "MYO_REPS" },
  { value: "CLUSTER" },
];

export const DAY_OF_WEEK_OPTIONS: { value: DayOfWeek }[] = [
  { value: "MONDAY" },
  { value: "TUESDAY" },
  { value: "WEDNESDAY" },
  { value: "THURSDAY" },
  { value: "FRIDAY" },
  { value: "SATURDAY" },
  { value: "SUNDAY" },
];

export const MUSCLE_SUB_REGION_OPTIONS: { value: MuscleSubRegion; parent: MuscleGroup }[] = [
  { value: "CHEST_UPPER", parent: "CHEST" },
  { value: "CHEST_MID", parent: "CHEST" },
  { value: "CHEST_LOWER", parent: "CHEST" },
  { value: "BACK_LATS", parent: "BACK" },
  { value: "BACK_MID", parent: "BACK" },
  { value: "BACK_LOWER", parent: "BACK" },
  { value: "SHOULDERS_ANTERIOR", parent: "SHOULDERS" },
  { value: "SHOULDERS_LATERAL", parent: "SHOULDERS" },
  { value: "SHOULDERS_POSTERIOR", parent: "SHOULDERS" },
  { value: "LEGS_QUADRICEPS", parent: "LEGS" },
  { value: "LEGS_HAMSTRINGS", parent: "LEGS" },
  { value: "LEGS_ADDUCTORS", parent: "LEGS" },
  { value: "GLUTES_MAX", parent: "GLUTES" },
  { value: "GLUTES_MEDIUS", parent: "GLUTES" },
  { value: "CORE_UPPER", parent: "CORE" },
  { value: "CORE_LOWER", parent: "CORE" },
  { value: "CORE_OBLIQUES", parent: "CORE" },
  { value: "CALVES_GASTROCNEMIUS", parent: "CALVES" },
  { value: "CALVES_SOLEUS", parent: "CALVES" },
];

export const MOVEMENT_PATTERN_OPTIONS: { value: MovementPattern }[] = [
  { value: "SQUAT" },
  { value: "HINGE" },
  { value: "LUNGE" },
  { value: "PUSH_HORIZONTAL" },
  { value: "PUSH_VERTICAL" },
  { value: "PULL_HORIZONTAL" },
  { value: "PULL_VERTICAL" },
  { value: "CARRY" },
  { value: "ROTATION" },
  { value: "ISOLATION" },
  { value: "OTHER" },
];

export const EQUIPMENT_OPTIONS: { value: Equipment }[] = [
  { value: "BARBELL" },
  { value: "DUMBBELL" },
  { value: "MACHINE" },
  { value: "ASSISTED_MACHINE" },
  { value: "SMITH_MACHINE" },
  { value: "CABLE" },
  { value: "BODYWEIGHT" },
  { value: "KETTLEBELL" },
  { value: "OTHER" },
];

export const MUSCLE_GROUP_OPTIONS: { value: MuscleGroup }[] = [
  { value: "CHEST" },
  { value: "BACK" },
  { value: "SHOULDERS" },
  { value: "BICEPS" },
  { value: "TRICEPS" },
  { value: "LEGS" },
  { value: "GLUTES" },
  { value: "CORE" },
  { value: "CALVES" },
  { value: "TRAPS" },
  { value: "FOREARMS" },
  { value: "FULL_BODY" },
];
