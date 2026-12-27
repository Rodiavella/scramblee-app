import type { Exercise, SetSide, SetTechnique } from "./exercise";

export type SetLog = {
  id: string;
  sessionId: string;
  exerciseId: string;
  exercise: Exercise;
  plannedSetId: string | null;
  setNumber: number;
  dropIndex: number;
  side: SetSide;
  reps: number | null;
  weight: number | null;
  durationSec: number | null;
  reachedFailure: boolean;
  technique: SetTechnique;
  updatedAt: string;
};

export type WorkoutSessionLayoutSet = {
  key: string;
  plannedSetId: string | null;
  setNumber: number;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  targetRirMin: number | null;
  targetRirMax: number | null;
  targetDurationSec: number | null;
  technique: SetTechnique;
};

export type WorkoutSessionLayoutExercise = {
  key: string;
  exercise: Exercise;
  restSeconds: number | null;
  unilateral: boolean;
  sets: WorkoutSessionLayoutSet[];
};

export type WorkoutSession = {
  id: string;
  userId: string;
  workoutId: string | null;
  date: string;
  durationMin: number | null;
  layout: WorkoutSessionLayoutExercise[] | null;
  createdAt: string;
};

export type WorkoutSessionSummary = WorkoutSession & {
  workout: { id: string; name: string } | null;
};

export type WorkoutSessionDetail = WorkoutSessionSummary & {
  setLogs: SetLog[];
};
