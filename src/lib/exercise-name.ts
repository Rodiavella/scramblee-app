import { translate } from "@/i18n/translate";
import type { Exercise } from "@/types/exercise";
import type { Locale } from "@/types/locale";

type NamedExercise = Pick<Exercise, "translations"> & Partial<Pick<Exercise, "equipment">>;

export function getExerciseBaseName(exercise: Pick<Exercise, "translations">, locale: Locale): string {
  const primaries = exercise.translations.filter((t) => t.isPrimary);
  const pool = primaries.length > 0 ? primaries : exercise.translations;
  return (
    pool.find((t) => t.locale === locale)?.name ??
    pool.find((t) => t.locale === "EN")?.name ??
    pool[0]?.name ??
    ""
  );
}

export function getExerciseName(exercise: NamedExercise, locale: Locale): string {
  const name = getExerciseBaseName(exercise, locale);
  if (!exercise.equipment || exercise.equipment === "OTHER") return name;
  return `${name} - ${translate(locale, `equipment.${exercise.equipment}`)}`;
}
