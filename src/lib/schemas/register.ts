import { z } from "zod";
import type { TranslationKey } from "@/i18n/translate";
import { isAdultBirthDate, parseBirthDate } from "@/lib/birth-date";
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
    birthDate: z.string().transform((value, ctx) => {
      const parsed = parseBirthDate(value);
      if (!parsed) {
        ctx.addIssue({ code: "custom", message: t("register.schema.invalidBirthDate") });
        return z.NEVER;
      }
      if (!isAdultBirthDate(parsed)) {
        ctx.addIssue({ code: "custom", message: t("register.schema.mustBeAdult") });
        return z.NEVER;
      }
      return parsed;
    }),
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
