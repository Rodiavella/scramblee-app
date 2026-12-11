
const MAX_DECIMAL_DIGITS = 2;

export const DECIMAL_SEPARATOR = ",";

export function sanitizeDecimalInput(
  raw: string,
  separator: "," | "." = DECIMAL_SEPARATOR,
  maxDecimals = MAX_DECIMAL_DIGITS,
): string | null {
  const escapedSeparator = separator === "." ? "\\." : ",";
  const pattern = new RegExp(`^\\d*(${escapedSeparator}\\d{0,${maxDecimals}})?$`);
  return pattern.test(raw) ? raw : null;
}

export function parseDecimalInput(raw: string): number {
  return Number(raw.replace(",", "."));
}

export function sanitizeIntegerInput(raw: string): string | null {
  return /^\d*$/.test(raw) ? raw : null;
}

export function formatDecimalInput(value: number): string {
  return String(value).replace(".", DECIMAL_SEPARATOR);
}
