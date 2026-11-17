import type { CreateUserGoalPayload } from "./userGoals";
import type { BodyFatFormula, BodyFatMethod, CheckIn } from "@/types/checkIn";
import type { Goal } from "@/types/goal";
import { apiClient } from "./client";

export function getLatestCheckIn() {
  return apiClient.get<CheckIn | null>("/check-ins/latest");
}

export type SkinfoldSites = {
  chestSkinfold?: number;
  abdominalSkinfold?: number;
  thighSkinfold?: number;
  tricepsSkinfold?: number;
  subscapularSkinfold?: number;
  suprailiacSkinfold?: number;
  midaxillarySkinfold?: number;
};

export type OnboardingCheckInPayload = {
  weight: number;
  bodyFatPercent?: number;
  bodyFatMethod?: BodyFatMethod;
  bodyFatFormula?: BodyFatFormula;
} & SkinfoldSites;

export function saveOnboardingCheckIn(payload: OnboardingCheckInPayload) {
  return apiClient.put<CheckIn>("/check-ins/onboarding", payload);
}

export type SkinfoldFormula = Extract<BodyFatFormula, "SKINFOLD_3_SITE" | "SKINFOLD_7_SITE">;

export type BodyFatSkinfoldPreviewQuery = SkinfoldSites & { formula: SkinfoldFormula };

export function previewSkinfoldBodyFat(query: BodyFatSkinfoldPreviewQuery) {
  const params = new URLSearchParams();
  params.set("formula", query.formula);
  for (const [key, value] of Object.entries(query)) {
    if (key === "formula" || value == null) continue;
    params.set(key, String(value));
  }
  return apiClient.get<{ bodyFatPercent: number | null }>(
    `/check-ins/body-fat-skinfold-preview?${params.toString()}`,
  );
}

export function getLatestWeeklyCheckIn() {
  return apiClient.get<CheckIn | null>("/check-ins/latest-weekly");
}

/** Trimmed to the 11 tape fields the mobile measurements screens ask for
 * (see lib/tape-fields.ts) — "shoulder" is a valid field on the API too,
 * just never sent from here. */
export type OnboardingMeasurementsPayload = {
  neck?: number;
  waist?: number;
  chest?: number;
  abdomen?: number;
  hip?: number;
  rightArm?: number;
  leftArm?: number;
  rightThigh?: number;
  leftThigh?: number;
  rightCalf?: number;
  leftCalf?: number;
};

export function saveOnboardingMeasurements(payload: OnboardingMeasurementsPayload) {
  return apiClient.patch<CheckIn>("/check-ins/onboarding/measurements", payload);
}

export type WeeklyCandidateDay = {
  date: string;
  consumedKcal: number;
  goalKcal: number;
  autoChecked: boolean;
};

export type WeeklyCheckInComputed = {
  isFirstCheckIn: boolean;
  firstCheckInDiffKg: number | null;
  paceKgPerWeek: number;
  rhoKcalPerKg: number;
  avgIntakeKcal: number;
  daysConsidered: number;
  calibrated: boolean;
  getWeekKcal: number;
  getPreviousKcal: number;
  getUpdatedKcal: number;
  calorieGoalRecalculated: number | null;
  plannedWeeklyRateKg: number | null;
  expectedWeeklyRateKgIfMaintain: number | null;
  scenario: "no_calibration" | "persistent_difference" | "small_difference" | null;
  workoutsCompleted: number;
  workoutsPlanned: number;
  avgStepsPerDay: number | null;
  avgWaterMlPerDay: number | null;
};

/** Trimmed from the web's shape — no skinfoldsDue/bodyFatFormula/
 * lastSkinfolds reading here (mobile never asks for skinfolds), though
 * the server still returns them; they're simply not part of this type. */
export type WeeklyCheckInPreview = {
  today: string;
  periodStart: string;
  periodEnd: string;
  isFirstCheckIn: boolean;
  lastCheckIn: { date: string; weightKg: number; onboarding: boolean } | null;
  activeGoal: {
    goal: Goal;
    calorieGoal: number;
    proteinGoal: number;
    carbGoal: number;
    fatGoal: number;
  } | null;
  candidateDays: WeeklyCandidateDay[];
  measurementsDue: boolean;
  lastMeasurements: Partial<Record<string, number | null>> | null;
  lastMeasurementsDate: string | null;
  computed: WeeklyCheckInComputed | null;
};

export type WeeklyCheckInPreviewPayload = {
  weight?: number;
  incompleteDates?: string[];
};

export function previewWeeklyCheckIn(payload: WeeklyCheckInPreviewPayload) {
  return apiClient.post<WeeklyCheckInPreview>("/check-ins/weekly/preview", payload);
}

export type WeeklyCheckInConfirmPayload = {
  weight: number;
  incompleteDates?: string[];
  measurements?: OnboardingMeasurementsPayload;
  decision: "MAINTAIN" | "ADJUST" | "CHANGE_PLAN";
  newGoal?: CreateUserGoalPayload;
};

export function confirmWeeklyCheckIn(payload: WeeklyCheckInConfirmPayload) {
  return apiClient.post<CheckIn>("/check-ins/weekly/confirm", payload);
}
