import type { Locale } from "./locale";

/** Mirrors fitmate-frontend's types/api.ts. Trimmed to what the app uses so far. */

export type Sex = "MALE" | "FEMALE";

export type ActivityLevel =
  | "SEDENTARY"
  | "LIGHT"
  | "MODERATE"
  | "ACTIVE"
  | "VERY_ACTIVE";

export type Weekday =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export type MeasurementFrequency =
  | "EVERY_CHECKIN"
  | "EVERY_15_DAYS"
  | "MONTHLY"
  | "NEVER";

export type MeasurementSystem = "METRIC" | "IMPERIAL";

export type BodyFatFormula = "MANUAL" | "SKINFOLD_3_SITE" | "SKINFOLD_7_SITE";

export type UserPreference = {
  id: string;
  userId: string;
  measurementSystem: MeasurementSystem;
  checkInWeekday: Weekday | null;
  measurementFrequency: MeasurementFrequency;
  language: Locale;
  waterMlPerKg: number;
  includeStepsInExpenditure: boolean;
  dailyStepsGoal: number;
  weeklyFeedbackEnabled: boolean;
  hideWeeklyWorkoutsCard: boolean;
  bodyFatFormula: BodyFatFormula;
  onboardingStep: string | null;
};

export type User = {
  id: string;
  profileComplete: boolean;
  email: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  city: string;
  state: string;
  country: string;
  document: string;
  phone: string;
  height: number;
  weight: number;
  sex: Sex;
  activityLevel: ActivityLevel | null;
  basalMetabolicRate: number | null;
  tdee: number | null;
  createdAt: string;
  updatedAt: string;
  preference?: UserPreference | null;
};
