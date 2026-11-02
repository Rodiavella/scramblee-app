import type { Locale } from "@/types/locale";

/**
 * Hand-rolled weekday name tables instead of `toLocaleDateString` —
 * Hermes's ICU data on Expo Go/iOS is partial and platform-inconsistent,
 * and these are the only two locales the app supports.
 */

const WEEKDAY_SHORT_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const WEEKDAY_SHORT_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const WEEKDAY_LONG_PT = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
];
const WEEKDAY_LONG_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** date.getDay() index (0 = Sunday) into a 3-letter weekday label. */
export function formatWeekdayShort(date: Date, locale: Locale): string {
  const table = locale === "EN" ? WEEKDAY_SHORT_EN : WEEKDAY_SHORT_PT;
  return table[date.getDay()];
}

/** date.getDay() index (0 = Sunday) into the full weekday name. */
export function formatWeekdayLong(date: Date, locale: Locale): string {
  const table = locale === "EN" ? WEEKDAY_LONG_EN : WEEKDAY_LONG_PT;
  return table[date.getDay()];
}
