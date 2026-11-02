import { router } from "expo-router";
import type { Exercise } from "@/types/exercise";

/**
 * The web's ExercisePickerScreen is a plain component the caller mounts
 * inline and gets a callback from directly. On mobile it's a full route
 * (so it covers the tab bar/whatever screen opened it, same as the web's
 * `fixed inset-0 z-50`), and Expo Router's typed params are string-only —
 * they can't carry a function or an Exercise[] back. This module is the
 * bridge: the opener registers a callback here before navigating, the
 * picker screen calls it (via consumeSelection) when the user confirms,
 * then clears it. Single in-memory slot is enough since only one picker
 * can be on screen at a time.
 */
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
