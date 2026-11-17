export type BodyFatMethod =
  | "BIOIMPEDANCE"
  | "SKINFOLD_CALIPER"
  | "DEXA"
  | "VISUAL_ESTIMATE"
  | "OTHER";

export type BodyFatFormula = "MANUAL" | "SKINFOLD_3_SITE" | "SKINFOLD_7_SITE";
export type SkinfoldFormula = Extract<BodyFatFormula, "SKINFOLD_3_SITE" | "SKINFOLD_7_SITE">;

export type CheckInDecision = "MAINTAIN" | "ADJUST" | "CHANGE_PLAN";

/** Trimmed to the fields the dashboard actually reads (date, onboarding,
 * paceKgPerWeek, getUpdatedKcal) plus the rest of the base check-in shape
 * for honesty with what the API really returns. */
export type CheckIn = {
  id: string;
  userId: string;
  userGoalId: string | null;
  date: string;
  weight: number;
  bodyFatPercent: number | null;
  bodyFatMethod: BodyFatMethod | null;
  chestSkinfold: number | null;
  abdominalSkinfold: number | null;
  thighSkinfold: number | null;
  tricepsSkinfold: number | null;
  subscapularSkinfold: number | null;
  suprailiacSkinfold: number | null;
  midaxillarySkinfold: number | null;
  onboarding: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  paceKgPerWeek: number | null;
  rhoKcalPerKg: number | null;
  avgIntakeKcal: number | null;
  daysConsidered: number | null;
  getWeekKcal: number | null;
  getPreviousKcal: number | null;
  getUpdatedKcal: number | null;
  calorieGoalRecalculated: number | null;
  decision: CheckInDecision | null;
  calorieGoalBefore: number | null;
  calorieGoalAfter: number | null;
  proteinGoalBefore: number | null;
  proteinGoalAfter: number | null;
  carbGoalBefore: number | null;
  carbGoalAfter: number | null;
  fatGoalBefore: number | null;
  fatGoalAfter: number | null;
};
