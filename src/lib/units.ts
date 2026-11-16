/**
 * Metric is canonical everywhere (backend, calculations, validation) —
 * these conversions exist only at the UI boundary, for screens that
 * let the user type/read a value in their chosen measurementSystem.
 * Never feed a converted value into a calculation function; convert to
 * metric first, calculate, then convert back only for display.
 */

export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

export function kgToLb(kg: number): number {
  return Math.round((kg / KG_PER_LB) * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round(lb * KG_PER_LB * 1000) / 1000;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / CM_PER_INCH;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round((totalInches - feet * 12) * 10) / 10;
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * CM_PER_INCH * 100) / 100;
}

/** Same scalar factor as kg<->lb — converting a rate (e.g. kg/week) works
 * identically to converting a plain mass. */
export const kgPerWeekToLbPerWeek = kgToLb;
export const lbPerWeekToKgPerWeek = lbToKg;

/** g/kg (bodyweight) <-> g/lb, e.g. for protein/fat intake targets. */
export function gPerKgToGPerLb(gPerKg: number): number {
  return Math.round(gPerKg * KG_PER_LB * 100) / 100;
}

export function gPerLbToGPerKg(gPerLb: number): number {
  return Math.round((gPerLb / KG_PER_LB) * 100) / 100;
}

const ML_PER_FL_OZ = 29.5735295625;

/** mL/kg (bodyweight) <-> US fl oz/lb, e.g. for the water-intake ratio. */
export function mlPerKgToFlOzPerLb(mlPerKg: number): number {
  const factor = KG_PER_LB / ML_PER_FL_OZ;
  return Math.round(mlPerKg * factor * 1000) / 1000;
}

export function flOzPerLbToMlPerKg(flOzPerLb: number): number {
  const factor = KG_PER_LB / ML_PER_FL_OZ;
  return Math.round((flOzPerLb / factor) * 100) / 100;
}
