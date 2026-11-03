import type { BodyFatMethod, CheckIn } from "@/types/checkIn";
import { apiClient } from "./client";

export function getLatestCheckIn() {
  return apiClient.get<CheckIn | null>("/check-ins/latest");
}

/** Trimmed to manual body fat % — the web's skinfold-calculator fields
 * (chestSkinfold, etc.) aren't ported, see onboarding's bodyFat screen. */
export type OnboardingCheckInPayload = {
  weight: number;
  bodyFatPercent?: number;
  bodyFatMethod?: BodyFatMethod;
};

export function saveOnboardingCheckIn(payload: OnboardingCheckInPayload) {
  return apiClient.put<CheckIn>("/check-ins/onboarding", payload);
}

export function getLatestWeeklyCheckIn() {
  return apiClient.get<CheckIn | null>("/check-ins/latest-weekly");
}
