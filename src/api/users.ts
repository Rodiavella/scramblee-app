import type { User, UserPreference } from "@/types/user";
import { apiClient } from "./client";

export function getCurrentUser() {
  return apiClient.get<User>("/users");
}

export type UpdatePreferencePayload = Partial<
  Pick<UserPreference, "hideWeeklyWorkoutsCard">
>;

export function updatePreference(payload: UpdatePreferencePayload) {
  return apiClient.patch<UserPreference>("/users/preferences", payload);
}
