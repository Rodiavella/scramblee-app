import type { User } from "@/types/user";
import { apiClient } from "./client";

export function getCurrentUser() {
  return apiClient.get<User>("/users");
}
