import { z } from "zod";
import type { TranslationKey } from "@/i18n/translate";
import { isValidFullName, normalizeFullName } from "@/lib/person-name";

export function createStartSchema(t: (key: TranslationKey) => string) {
  return z.object({
    fullName: z
      .string()
      .transform((value) => normalizeFullName(value))
      .refine((value) => isValidFullName(value), t("register.schema.requireFullName")),
    email: z.email(t("register.schema.requireEmail")),
  });
}

export type StartFormInput = z.input<ReturnType<typeof createStartSchema>>;
export type StartFormOutput = z.output<ReturnType<typeof createStartSchema>>;

export function createFinishSchema(t: (key: TranslationKey) => string) {
  return z.object({
    // The date picker's maximumDate is pinned to exactly 18 years ago
    // (see lib/birth-date.ts, maxAdultBirthDate), so an underage date
    // can't even be selected — no separate age check needed here. The
    // backend still re-validates independently at registration time.
    birthDate: z
      .date()
      .nullable()
      .refine((value) => value !== null, t("register.schema.requireBirthDate"))
      .transform((value) => value as Date),
    password: z
      .string()
      .min(8, t("register.schema.passwordTooShort"))
      .max(72, t("register.schema.passwordTooLong")),
    acceptTerms: z
      .boolean()
      .refine((value) => value === true, t("register.schema.requireAcceptTerms")),
  });
}

export type FinishFormInput = z.input<ReturnType<typeof createFinishSchema>>;
export type FinishFormOutput = z.output<ReturnType<typeof createFinishSchema>>;
