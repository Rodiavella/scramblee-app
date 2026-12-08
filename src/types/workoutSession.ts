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
};

export type WorkoutSession = {
  id: string;
  userId: string;
  workoutId: string | null;
  date: string;
  durationMin: number | null;
  createdAt: string;
};

export type WorkoutSessionSummary = WorkoutSession & {
  workout: { id: string; name: string } | null;
};

export type WorkoutSessionDetail = WorkoutSessionSummary & {
  setLogs: SetLog[];
};
