import { z } from "zod";
import type { TranslationKey } from "@/i18n/translate";

export function createForgotPasswordEmailSchema(t: (key: TranslationKey) => string) {
  return z.object({
    email: z.email(t("resetPassword.schema.invalidEmail")),
  });
}

export type ForgotPasswordEmailFormInput = z.input<ReturnType<typeof createForgotPasswordEmailSchema>>;

export function createResetPasswordSchema(t: (key: TranslationKey) => string) {
  return z.object({
    password: z
      .string()
      .min(8, t("resetPassword.schema.passwordTooShort"))
      .max(72, t("resetPassword.schema.passwordTooLong")),
  });
}

export type ResetPasswordFormInput = z.input<ReturnType<typeof createResetPasswordSchema>>;
