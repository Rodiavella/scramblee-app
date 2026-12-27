import type {
  Equipment,
  Exercise,
  ExerciseLastPerformance,
  ExerciseLaterality,
  ExerciseMeasurementType,
  MovementPattern,
  MuscleGroup,
  MuscleSubRegion,
} from "@/types/exercise";
import type { Locale } from "@/types/locale";
import { apiClient } from "./client";

export function searchExercises(
  search: string,
  locale: Locale,
  primaryMuscleGroup?: MuscleGroup,
  mine?: boolean,
  equipment?: Equipment,
) {
  const params = new URLSearchParams({ take: "20", locale });
  if (search) params.set("search", search);
  if (primaryMuscleGroup) params.set("primaryMuscleGroup", primaryMuscleGroup);
  if (mine) params.set("mine", "true");
  if (equipment) params.set("equipment", equipment);
  return apiClient.get<Exercise[]>(`/exercises?${params.toString()}`);
}

export type CreateExercisePayload = {
  name: string;
  locale: Locale;
  primaryMuscleGroup: MuscleGroup;
  equipment: Equipment;
  secondaryMuscleGroups?: MuscleGroup[];
  movementPattern?: MovementPattern;
  muscleSubRegion?: MuscleSubRegion;
  laterality?: ExerciseLaterality;
  measurementType?: ExerciseMeasurementType;
};

export function createExercise(payload: CreateExercisePayload) {
  return apiClient.post<Exercise>("/exercises", payload);
}

export type UpdateExercisePayload = Partial<CreateExercisePayload>;

export function updateExercise(id: string, payload: UpdateExercisePayload) {
  return apiClient.patch<Exercise>(`/exercises/${id}`, payload);
}

export function deleteExercise(id: string) {
  return apiClient.delete<void>(`/exercises/${id}`);
}

export function getExerciseLastPerformance(exerciseId: string, excludeSessionId?: string) {
  const params = excludeSessionId
    ? `?${new URLSearchParams({ excludeSessionId }).toString()}`
    : "";
  return apiClient.get<ExerciseLastPerformance | null>(
    `/exercises/${exerciseId}/last-performance${params}`,
  );
}
