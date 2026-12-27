import type { SetSide, SetTechnique } from "@/types/exercise";
import type {
  SetLog,
  WorkoutSession,
  WorkoutSessionDetail,
  WorkoutSessionLayoutExercise,
  WorkoutSessionSummary,
} from "@/types/workoutSession";
import { apiClient } from "./client";

export type CreateWorkoutSessionPayload = {
  workoutId?: string;
  date?: string;
};

export function createWorkoutSession(payload: CreateWorkoutSessionPayload) {
  return apiClient.post<WorkoutSession>("/workout-sessions", payload);
}

export function getWorkoutSessions() {
  return apiClient.get<WorkoutSessionSummary[]>("/workout-sessions");
}

export function getActiveWorkoutSession() {
  return apiClient.get<WorkoutSessionSummary | null>("/workout-sessions/active");
}

export function getWorkoutSession(id: string) {
  return apiClient.get<WorkoutSessionDetail>(`/workout-sessions/${id}`);
}

export function deleteWorkoutSession(id: string) {
  return apiClient.delete<void>(`/workout-sessions/${id}`);
}

export type UpdateWorkoutSessionPayload = {
  date?: string;
  durationMin?: number;
  layout?: WorkoutSessionLayoutExercise[];
};

export function updateWorkoutSession(id: string, payload: UpdateWorkoutSessionPayload) {
  return apiClient.patch<WorkoutSession>(`/workout-sessions/${id}`, payload);
}

export type CreateSetLogPayload = {
  exerciseId: string;
  plannedSetId?: string;
  setNumber: number;
  dropIndex?: number;
  side?: SetSide;
  reps?: number;
  weight?: number;
  durationSec?: number;
  reachedFailure?: boolean;
  technique?: SetTechnique;
};

export function createSetLog(sessionId: string, payload: CreateSetLogPayload) {
  return apiClient.post<SetLog>(`/workout-sessions/${sessionId}/set-logs`, payload);
}

export type UpdateSetLogPayload = Partial<CreateSetLogPayload>;

export function updateSetLog(sessionId: string, setLogId: string, payload: UpdateSetLogPayload) {
  return apiClient.patch<SetLog>(`/workout-sessions/${sessionId}/set-logs/${setLogId}`, payload);
}

export function deleteSetLog(sessionId: string, setLogId: string) {
  return apiClient.delete<void>(`/workout-sessions/${sessionId}/set-logs/${setLogId}`);
}
