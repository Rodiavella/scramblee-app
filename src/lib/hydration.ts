export function calculateWaterGoalMl(weightKg: number, mlPerKg: number): number {
  return Math.round(weightKg * mlPerKg);
}

/**
 * Ported from fitmate-frontend's lib/hydration.ts. Truncates (not rounds)
 * to 2 decimals, then trims trailing zeros — matches the web app's
 * `toLocaleString(..., {minimumFractionDigits:0, maximumFractionDigits:2})`
 * without depending on Intl.
 */
export function formatLitersValue(ml: number): string {
  const liters = Math.floor(ml / 10) / 100;
  const trimmed = liters.toFixed(2).replace(/\.?0+$/, "");
  return trimmed.replace(".", ",");
}
