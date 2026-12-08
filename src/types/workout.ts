import type { Exercise, SetTechnique, DayOfWeek, MuscleGroup, MuscleSubRegion } from "./exercise";

export type WorkoutExerciseSet = {
  id: string;
  workoutExerciseId: string;
  setNumber: number;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  targetRirMin: number | null;
  targetRirMax: number | null;
  targetDurationSec: number | null;
  technique: SetTechnique;
};

export type WorkoutExercise = {
  id: string;
  workoutId: string;
  exerciseId: string;
  exercise: Exercise;
  order: number;
  restSeconds: number | null;
  unilateral: boolean;
  sets: WorkoutExerciseSet[];
};

export type Workout = {
  id: string;
  userId: string;
  name: string;
  daysOfWeek: DayOfWeek[];
  createdAt: string;
  exercises: WorkoutExercise[];
};

export type VolumeReportSubRegion = {
  subRegion: MuscleSubRegion;
  plannedWeeklySets: number;
  executedWeeklySets: number;
};

export type VolumeReportGroup = {
  muscleGroup: MuscleGroup;
  plannedWeeklySets: number;
  executedWeeklySets: number;
  subRegions: VolumeReportSubRegion[];
};

export type VolumeReport = {
  byMuscleGroup: VolumeReportGroup[];
};
