import type { CreateUserGoalPayload } from "./userGoals";
import type { BodyFatFormula, BodyFatMethod, CheckIn, SkinfoldFormula } from "@/types/checkIn";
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

export type OnboardingMeasurementsPayload = {
  neck?: number;
  waist?: number;
  chest?: number;
  shoulder?: number;
  abdomen?: number;
  hip?: number;
  rightArm?: number;
  leftArm?: number;
  rightForearm?: number;
  leftForearm?: number;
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
  bmrKcal?: number;
  calorieGoalRecalculated: number | null;
  plannedWeeklyRateKg: number | null;
  expectedWeeklyRateKgIfMaintain: number | null;
  scenario: "no_calibration" | "persistent_difference" | "small_difference" | null;
  workoutsCompleted: number;
  workoutsPlanned: number;
  avgStepsPerDay: number | null;
  avgWaterMlPerDay: number | null;
  measurementFeedback: MeasurementFeedback | null;
};

export type MeasurementRegion =
  | "arms"
  | "forearms"
  | "chest"
  | "shoulders"
  | "waist"
  | "hip"
  | "thighs"
  | "calves";

export type MeasurementFeedbackItem = {
  code: string;
  tone: "positive" | "neutral" | "caution";
  params: Record<string, number | string | string[]>;
};

export type BodyCompositionChange = {
  daysBetween: number;
  fatPercentDelta: number;
  fatMassDeltaKg: number;
  leanMassDeltaKg: number;
  significant: boolean;
};

export type MeasurementFeedback = {
  daysBetween: number | null;
  comparedWithDate: string | null;
  compositionComparedWithDate: string | null;
  changes: { region: MeasurementRegion; deltaCm: number }[];
  composition: BodyCompositionChange | null;
  items: MeasurementFeedbackItem[];
};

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
  bodyFatPercent?: number;
  bodyFatMethod?: BodyFatMethod;
  incompleteDates?: string[];
  measurements?: OnboardingMeasurementsPayload;
};

export function previewWeeklyCheckIn(payload: WeeklyCheckInPreviewPayload) {
  return apiClient.post<WeeklyCheckInPreview>("/check-ins/weekly/preview", payload);
}

export type WeeklyCheckInConfirmPayload = {
  weight: number;
  bodyFatPercent?: number;
  bodyFatMethod?: BodyFatMethod;
  incompleteDates?: string[];
  measurements?: OnboardingMeasurementsPayload;
  decision: "MAINTAIN" | "ADJUST" | "CHANGE_PLAN";
  newGoal?: CreateUserGoalPayload;
};

export function confirmWeeklyCheckIn(payload: WeeklyCheckInConfirmPayload) {
  return apiClient.post<CheckIn>("/check-ins/weekly/confirm", payload);
}

export function getCheckIns() {
  return apiClient.get<CheckIn[]>("/check-ins");
}
