import type { Weekday } from "@/types/user";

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

export const CHECK_IN_OVERDUE_WARNING_DAYS = 2;

function nextCheckInDueDate(
  lastCheckInDate: Date | null,
  weekday: Weekday,
  intervalDays: number,
): Date {
  const today = new Date();
  if (!lastCheckInDate) {
    return addDays(today, daysUntilWeekdayFrom(today, weekday));
  }
  const earliest = addDays(lastCheckInDate, intervalDays - CHECK_IN_OVERDUE_WARNING_DAYS);
  return addDays(earliest, daysUntilWeekdayFrom(earliest, weekday));
}

export function daysUntilNextCheckIn(
  lastCheckInDate: Date | null,
  weekday: Weekday,
  intervalDays: number,
): number {
  const dueDate = nextCheckInDueDate(lastCheckInDate, weekday, intervalDays);
  return Math.max(0, daysBetweenDays(new Date(), dueDate));
}

export function checkInOverdueDays(
  lastCheckInDate: Date | null,
  weekday: Weekday,
  intervalDays: number,
): number | null {
  if (!lastCheckInDate) return null;
  const dueDate = nextCheckInDueDate(lastCheckInDate, weekday, intervalDays);
  const overdue = daysBetweenDays(dueDate, new Date());
  return overdue >= 1 && overdue <= CHECK_IN_OVERDUE_WARNING_DAYS ? overdue : null;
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

export function toUtcEncodedIsoString(date: Date): string {
  return new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
    ),
  ).toISOString();
}
