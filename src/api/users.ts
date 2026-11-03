import type { BodyFatFormula, MeasurementFrequency, MeasurementSystem, User, UserPreference, Weekday } from "@/types/user";
import type { Locale } from "@/types/locale";
import { apiClient } from "./client";

export function getCurrentUser() {
  return apiClient.get<User>("/users");
}

export type UpdatePreferencePayload = {
  measurementSystem?: MeasurementSystem;
  checkInWeekday?: Weekday;
  measurementFrequency?: MeasurementFrequency;
  language?: Locale;
  waterMlPerKg?: number;
  dailyStepsGoal?: number;
  weeklyFeedbackEnabled?: boolean;
  includeStepsInExpenditure?: boolean;
  bodyFatFormula?: BodyFatFormula;
  hideWeeklyWorkoutsCard?: boolean;
  onboardingStep?: string;
};

export function updatePreference(payload: UpdatePreferencePayload) {
  return apiClient.patch<UserPreference>("/users/preferences", payload);
}

export type DeleteAccountPayload = {
  password: string;
  reason: string;
  reasonDetail?: string;
};

export function deleteAccount(payload: DeleteAccountPayload) {
  return apiClient.post<void>("/users/delete", payload);
}
