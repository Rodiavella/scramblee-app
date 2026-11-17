import type { Locale } from "@/types/locale";
import type { TranslationKey } from "@/i18n/translate";
import { addDays, isSameDay } from "./date-utils";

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

export function formatWeekdayShort(date: Date, locale: Locale): string {
  const table = locale === "EN" ? WEEKDAY_SHORT_EN : WEEKDAY_SHORT_PT;
  return table[date.getDay()];
}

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

export function formatShortDayMonth(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${MONTH_SHORT_EN[date.getMonth()]} ${date.getDate()}`;
  }
  return `${date.getDate()} ${MONTH_SHORT_PT[date.getMonth()]}`;
}

function formatDayMonth(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${MONTH_SHORT_EN[date.getMonth()]} ${date.getDate()}`;
  }
  return `${date.getDate()} de ${MONTH_LONG_PT[date.getMonth()]}`;
}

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

export function formatDayDate(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${formatWeekdayShort(date, locale)}, ${MONTH_SHORT_EN[date.getMonth()]} ${date.getDate()}`;
  }
  const weekday = formatWeekdayLong(date, locale).replace("-feira", "");
  return `${weekday}, ${date.getDate()} ${MONTH_SHORT_PT[date.getMonth()]}`;
}

export function formatFullDayDate(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${formatWeekdayLong(date, locale)}, ${MONTH_LONG_EN[date.getMonth()]} ${date.getDate()}`;
  }
  const weekday = formatWeekdayLong(date, locale).replace("-feira", "");
  return `${weekday}, ${date.getDate()} de ${MONTH_LONG_PT[date.getMonth()]}`;
}

export function formatMonthYear(date: Date, locale: Locale): string {
  if (locale === "EN") {
    return `${MONTH_LONG_EN[date.getMonth()]} ${date.getFullYear()}`;
  }
  return `${MONTH_LONG_PT[date.getMonth()]} de ${date.getFullYear()}`;
}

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
