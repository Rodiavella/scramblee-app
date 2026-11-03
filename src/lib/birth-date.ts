/** Ported from fitmate-frontend's lib/birth-date.ts. */

const MIN_YEAR = 1900;

export const MIN_USER_AGE_YEARS = 18;

export function formatBirthDateInput(rawValue: string): string {
  const digits = rawValue.replace(/\D/g, "").slice(0, 8);
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);

  let result = day;
  if (month) result += `/${month}`;
  if (year) result += `/${year}`;
  if (digits.length === 2) result += "/";
  if (digits.length === 4) result += "/";
  return result;
}

export function parseBirthDate(displayValue: string, today: Date = new Date()): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(displayValue);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < MIN_YEAR) return null;

  const date = new Date(year, month - 1, day);
  const isRealDate = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  if (!isRealDate) return null;

  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (date > startOfToday) return null;

  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function isAdultBirthDate(isoDate: string, today: Date = new Date()): boolean {
  const [year, month, day] = isoDate.split("-").map(Number);
  let age = today.getFullYear() - year;
  const hadBirthdayThisYear = today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  if (!hadBirthdayThisYear) age -= 1;
  return age >= MIN_USER_AGE_YEARS;
}
