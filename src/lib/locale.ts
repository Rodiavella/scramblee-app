import type { Locale } from "@/types/locale";
import type { TranslationKey } from "@/i18n/translate";
import { addDays, isSameDay } from "./date-utils";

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

const MONTH_LONG_PT = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const MONTH_LONG_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTH_SHORT_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTH_SHORT_PT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

/** "15 out" (PT) / "Oct 15" (EN) — short day+month, no weekday, used in the
 * weekly check-in's header ("Check-in · 15 out"). */
export function formatShortDayMonth(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${MONTH_SHORT_EN[date.getMonth()]} ${date.getDate()}`;
  }
  return `${date.getDate()} ${MONTH_SHORT_PT[date.getMonth()]}`;
}

/** "15 de outubro" (PT) / "Oct 15" (EN) — the day+month half of the food
 * diary's header date, ported from date-utils.ts's formatDiaryHeaderDate. */
function formatDayMonth(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${MONTH_SHORT_EN[date.getMonth()]} ${date.getDate()}`;
  }
  return `${date.getDate()} de ${MONTH_LONG_PT[date.getMonth()]}`;
}

/**
 * Ported from fitmate-frontend's lib/date-utils.ts formatDiaryHeaderDate —
 * "Hoje, 15 de outubro" / "Ontem, 15 de outubro" / "Terça, 15 de outubro".
 * The web version strips "-feira" off the PT long weekday name for this
 * specific label ("terça-feira" -> "Terça") — formatWeekdayLong keeps the
 * suffix because other call sites need the full name, so it's stripped
 * only here.
 */
export function formatDiaryHeaderDate(
  date: Date,
  locale: Locale,
  t: (key: TranslationKey) => string,
): string {
  const dayMonth = formatDayMonth(date, locale);
  const today = new Date();
  if (isSameDay(date, today)) return `${t("common.today")}, ${dayMonth}`;
  if (isSameDay(date, addDays(today, -1))) {
    return `${t("common.yesterday")}, ${dayMonth}`;
  }
  const weekday = formatWeekdayLong(date, locale).replace("-feira", "");
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized}, ${dayMonth}`;
}

/**
 * Ported from fitmate-frontend's lib/date-utils.ts formatDayDate —
 * "terça, 28 out" (PT, long weekday minus "-feira" + short month without
 * the trailing period) / "Tue, Oct 28" (EN, short weekday + short month).
 */
export function formatDayDate(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${formatWeekdayShort(date, locale)}, ${MONTH_SHORT_EN[date.getMonth()]} ${date.getDate()}`;
  }
  const weekday = formatWeekdayLong(date, locale).replace("-feira", "");
  return `${weekday}, ${date.getDate()} ${MONTH_SHORT_PT[date.getMonth()]}`;
}

/** Ported from fitmate-frontend's lib/date-utils.ts formatFullDayDate —
 * "quinta, 15 de outubro" (PT) / "Thursday, October 15" (EN). Used by the
 * weekly check-in and post-onboarding measurements flows. */
export function formatFullDayDate(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${formatWeekdayLong(date, locale)}, ${MONTH_LONG_EN[date.getMonth()]} ${date.getDate()}`;
  }
  const weekday = formatWeekdayLong(date, locale).replace("-feira", "");
  return `${weekday}, ${date.getDate()} de ${MONTH_LONG_PT[date.getMonth()]}`;
}

/** "fevereiro de 2027" (PT) / "February 2027" (EN) — used by the
 * onboarding pace screen's weight-target projection card. */
export function formatMonthYear(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${MONTH_LONG_EN[date.getMonth()]} ${date.getFullYear()}`;
  }
  return `${MONTH_LONG_PT[date.getMonth()]} de ${date.getFullYear()}`;
}

/** Ported from fitmate-frontend's lib/date-utils.ts formatDayLabel —
 * "Hoje"/"Ontem"/"Amanhã" or the full formatDayDate otherwise. */
export function formatDayLabel(
  date: Date,
  locale: Locale,
  t: (key: TranslationKey) => string,
): string {
  const today = new Date();
  if (isSameDay(date, today)) return t("common.today");
  if (isSameDay(date, addDays(today, -1))) return t("common.yesterday");
  if (isSameDay(date, addDays(today, 1))) return t("common.tomorrow");
  return formatDayDate(date, locale);
}

/** Ported from fitmate-frontend's lib/date-utils.ts formatRecentDateLabel —
 * "Hoje"/"Ontem" or a plain numeric date (dd/mm/yyyy PT, mm/dd/yyyy EN). */
export function formatRecentDateLabel(
  date: Date,
  locale: Locale,
  t: (key: TranslationKey) => string,
): string {
  const today = new Date();
  if (isSameDay(date, today)) return t("common.today");
  if (isSameDay(date, addDays(today, -1))) return t("common.yesterday");
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return locale === "EN" ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
}
