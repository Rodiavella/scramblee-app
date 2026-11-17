export const WHO_WATER_ML_PER_KG_MIN = 35;
export const WHO_WATER_ML_PER_KG_MAX = 40;

export function calculateWaterGoalMl(weightKg: number, mlPerKg: number): number {
  return Math.round(weightKg * mlPerKg);
}

export function formatLiters(ml: number): string {
  return `${(ml / 1000).toFixed(3)}L`;
}

export function formatLitersValue(ml: number): string {
  const liters = Math.floor(ml / 10) / 100;
  const trimmed = liters.toFixed(2).replace(/\.?0+$/, "");
  return trimmed.replace(".", ",");
}

const ML_PER_FL_OZ = 29.5735295625;

export function formatFlOzValue(ml: number): string {
  const flOz = Math.floor((ml / ML_PER_FL_OZ) * 10) / 10;
  const trimmed = flOz.toFixed(1).replace(/\.0$/, "");
  return trimmed.replace(".", ",");
}
