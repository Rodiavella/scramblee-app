import type { SetTechnique, DayOfWeek } from "@/types/exercise";
import type { VolumeReport, Workout } from "@/types/workout";
import { apiClient } from "./client";

export function getWorkouts() {
  return apiClient.get<Workout[]>("/workouts");
}

export function getWorkout(id: string) {
  return apiClient.get<Workout>(`/workouts/${id}`);
}

export function getWorkoutVolumeReport() {
  return apiClient.get<VolumeReport>("/workouts/report");
}

export type CreateWorkoutSetPayload = {
  setNumber: number;
  targetRepsMin?: number;
  targetRepsMax?: number;
  targetRirMin?: number;
  targetRirMax?: number;
  targetDurationSec?: number;
  technique?: SetTechnique;
};

export type CreateWorkoutExercisePayload = {
  exerciseId: string;
  order: number;
  restSeconds?: number;
  unilateral?: boolean;
  sets: CreateWorkoutSetPayload[];
};

export type CreateWorkoutPayload = {
  name: string;
  daysOfWeek?: DayOfWeek[];
  exercises: CreateWorkoutExercisePayload[];
};

export function createWorkout(payload: CreateWorkoutPayload) {
  return apiClient.post<Workout>("/workouts", payload);
}

export function updateWorkout(id: string, payload: CreateWorkoutPayload) {
  return apiClient.patch<Workout>(`/workouts/${id}`, payload);
}

export function deleteWorkout(id: string) {
  return apiClient.delete<void>(`/workouts/${id}`);
}
