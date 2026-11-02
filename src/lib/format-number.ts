/**
 * Always "." as thousands separator, regardless of locale — mirrors the
 * web app's deliberate convention (comma = decimal, period = thousands,
 * documented in PROJECT_CONTEXT.md). Hand-rolled instead of
 * `toLocaleString` to avoid depending on Hermes's partial ICU data on
 * Expo Go/iOS.
 */
export function formatNumber(value: number): string {
  const rounded = Math.round(value);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
