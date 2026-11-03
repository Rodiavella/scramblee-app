/** Ported verbatim from fitmate-frontend's lib/weekly-check-in.ts (which
 * itself mirrors the backend's common/weekly-check-in.util.ts
 * adjustMacrosForNewCalorieGoal) — used client-side to preview the
 * "Ajustar"/"Mudar objetivo" macro split before confirming, matching
 * exactly what the server would compute for the same inputs. */

const MIN_CARB_GOAL_GRAMS = 50;

export type MacroGoals = {
  calorieGoal: number;
  proteinGoal: number;
  carbGoal: number;
  fatGoal: number;
};

export function adjustMacrosForNewCalorieGoal(
  current: MacroGoals,
  newCalorieGoal: number,
): MacroGoals {
  const deltaKcal = newCalorieGoal - current.calorieGoal;
  let carbGoal = current.carbGoal + deltaKcal / 4;
  let fatGoal = current.fatGoal;

  if (carbGoal < MIN_CARB_GOAL_GRAMS) {
    const shortfallKcal = (MIN_CARB_GOAL_GRAMS - carbGoal) * 4;
    carbGoal = MIN_CARB_GOAL_GRAMS;
    fatGoal = Math.max(0, fatGoal - shortfallKcal / 9);
  }

  return {
    calorieGoal: newCalorieGoal,
    proteinGoal: current.proteinGoal,
    carbGoal: Math.round(carbGoal),
    fatGoal: Math.round(fatGoal),
  };
}

/** "+1,50" / "-0,80" / "0,00" — always 2 decimals, comma separator, sign
 * omitted only at exactly zero. Ported from the same web file. */
export function formatSignedKg(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const formatted = Math.abs(rounded).toFixed(2).replace(".", ",");
  if (rounded === 0) return formatted;
  return rounded > 0 ? `+${formatted}` : `-${formatted}`;
}
