import type { Weekday } from "@/types/user";

/** Ported from fitmate-frontend's lib/date-utils.ts — trimmed to what the
 * dashboard needs (no Intl-dependent formatters here, see lib/locale.ts). */

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

const JS_DAY_INDEX_TO_WEEKDAY: Weekday[] = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

export function daysUntilWeekdayFrom(from: Date, target: Weekday): number {
  const fromIndex = from.getDay();
  const targetIndex = JS_DAY_INDEX_TO_WEEKDAY.indexOf(target);
  return (targetIndex - fromIndex + 7) % 7;
}

export function daysBetweenDays(from: Date, to: Date): number {
  return Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      86_400_000,
  );
}

export const MIN_CHECK_IN_INTERVAL_DAYS = 7;

export function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

export function daysUntilNextCheckIn(
  lastCheckInDate: Date | null,
  weekday: Weekday,
  minIntervalDays: number,
): number {
  const today = new Date();
  const earliestAllowed = lastCheckInDate
    ? addDays(lastCheckInDate, minIntervalDays)
    : today;
  const anchor =
    daysBetweenDays(today, earliestAllowed) > 0 ? earliestAllowed : today;
  return (
    daysBetweenDays(today, anchor) + daysUntilWeekdayFrom(anchor, weekday)
  );
}

export function toNaiveIsoString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toDateOnlyString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dayRange(day: Date): { from: string; to: string } {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0);
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59);
  return { from: toNaiveIsoString(start), to: toNaiveIsoString(end) };
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** The API's naive datetime strings encode the logging user's local digits
 * as if they were UTC (see PROJECT_CONTEXT.md's naiveDateTime fix) — read
 * them back with UTC getters, never local ones. */
export function naiveDateTimeHour(apiDateString: string): number {
  return new Date(apiDateString).getUTCHours();
}

export function naiveDateTimeDay(apiDateString: string): Date {
  const date = new Date(apiDateString);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function dateForHour(day: Date, hour: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0);
}
