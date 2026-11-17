import { router } from "expo-router";
import type { Exercise } from "@/types/exercise";

let pendingCallback: ((exercises: Exercise[]) => void) | null = null;
let pendingAlreadyInWorkoutIds: string[] = [];

export function openExercisePicker(
  alreadyInWorkoutIds: string[],
  onSelect: (exercises: Exercise[]) => void,
) {
  pendingAlreadyInWorkoutIds = alreadyInWorkoutIds;
  pendingCallback = onSelect;
  router.push("/activities/exercise-picker");
}

export function consumeAlreadyInWorkoutIds(): string[] {
  return pendingAlreadyInWorkoutIds;
}

export function consumeExercisePickerSelection(exercises: Exercise[]) {
  pendingCallback?.(exercises);
  pendingCallback = null;
  pendingAlreadyInWorkoutIds = [];
}
