import { z } from "zod";
import type { TranslationKey } from "@/i18n/translate";

export function createLoginSchema(t: (key: TranslationKey) => string) {
  return z.object({
    email: z.email(t("login.schema.invalidEmail")),
    password: z.string().min(1, t("login.schema.requirePassword")),
  });
}

export type LoginFormInput = z.input<ReturnType<typeof createLoginSchema>>;
