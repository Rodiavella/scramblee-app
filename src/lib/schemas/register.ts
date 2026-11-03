import { z } from "zod";
import type { TranslationKey } from "@/i18n/translate";
import { isAdultBirthDate, parseBirthDate } from "@/lib/birth-date";
import { isValidFullName, normalizeFullName } from "@/lib/person-name";

export function createEmailSchema(t: (key: TranslationKey) => string) {
  return z.object({
    email: z.email(t("register.schema.requireEmail")),
  });
}

export type EmailFormInput = z.input<ReturnType<typeof createEmailSchema>>;

export function createAboutYouSchema(t: (key: TranslationKey) => string) {
  return z.object({
    fullName: z
      .string()
      .transform((value) => normalizeFullName(value))
      .refine((value) => isValidFullName(value), t("register.schema.requireFullName")),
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
  });
}

export type AboutYouFormInput = z.input<ReturnType<typeof createAboutYouSchema>>;
export type AboutYouFormOutput = z.output<ReturnType<typeof createAboutYouSchema>>;
