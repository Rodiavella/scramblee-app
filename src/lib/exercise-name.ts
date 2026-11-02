import type { Exercise } from "@/types/exercise";
import type { Locale } from "@/types/locale";

export function getExerciseName(exercise: Pick<Exercise, "translations">, locale: Locale): string {
  const primaries = exercise.translations.filter((t) => t.isPrimary);
  const pool = primaries.length > 0 ? primaries : exercise.translations;
  return (
    pool.find((t) => t.locale === locale)?.name ??
    pool.find((t) => t.locale === "EN")?.name ??
    pool[0]?.name ??
    ""
  );
}
