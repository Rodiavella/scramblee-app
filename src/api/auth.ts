import type { User } from "@/types/user";
import { apiClient, getRefreshToken } from "./client";

export type LoginPayload = {
  email: string;
  password: string;
};

export type MobileAuthResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
};

export function loginUser(payload: LoginPayload) {
  return apiClient.post<MobileAuthResponse>("/auth/login", payload);
}

export function logoutUser() {
  return apiClient.post<{ ok: boolean }>("/auth/logout", {
    refreshToken: getRefreshToken(),
  });
}
