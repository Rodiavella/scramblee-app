export const MIN_USER_AGE_YEARS = 18;
export const MIN_BIRTH_YEAR = 1900;

export function formatBirthDateDisplay(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}

export function toIsoDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The latest birth date that is still 18 years old or older today — used
 * as the date picker's `maximumDate` so an underage date can't even be
 * scrolled to, instead of validating it after the fact. */
export function maxAdultBirthDate(today: Date = new Date()): Date {
  return new Date(today.getFullYear() - MIN_USER_AGE_YEARS, today.getMonth(), today.getDate());
}

export function minBirthDate(): Date {
  return new Date(MIN_BIRTH_YEAR, 0, 1);
}
