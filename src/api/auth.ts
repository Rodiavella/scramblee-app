import type { User } from "@/types/user";
import type { Locale } from "@/types/locale";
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

export function startEmailVerification(email: string, language: Locale) {
  return apiClient.post<{ sent: boolean }>("/auth/email-verification/start", { email, language });
}

export function confirmEmailVerification(email: string, code: string) {
  return apiClient.post<{ verificationToken: string }>("/auth/email-verification/confirm", { email, code });
}

export type RegisterPayload = {
  email: string;
  verificationToken: string;
  fullName: string;
  birthDate: string;
  password: string;
  acceptTerms: true;
  language: Locale;
};

export function registerUser(payload: RegisterPayload) {
  return apiClient.post<MobileAuthResponse>("/auth/register", payload);
}

export function logoutUser() {
  return apiClient.post<{ ok: boolean }>("/auth/logout", {
    refreshToken: getRefreshToken(),
  });
}
