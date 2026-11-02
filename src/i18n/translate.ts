import en from "./en";
import { pt, type Dictionary } from "./pt";
import type { Locale } from "@/types/locale";

type PathsOf<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : PathsOf<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type TranslationKey = PathsOf<Dictionary>;

const DICTIONARIES: Record<Locale, Dictionary> = { PT: pt, EN: en };

function lookup(dictionary: Dictionary, key: string): string {
  const value = key
    .split(".")
    .reduce<unknown>(
      (node, segment) =>
        node && typeof node === "object"
          ? (node as Record<string, unknown>)[segment]
          : undefined,
      dictionary,
    );
  return typeof value === "string" ? value : key;
}

function interpolate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const template = lookup(DICTIONARIES[locale], key);
  return interpolate(template, vars);
}
