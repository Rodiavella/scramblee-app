export const ESTIMATED_ONE_REP_MAX_REP_CAP = 12;

const TOLERANCE = 1e-9;

export type StrengthSet = { weight: number; reps: number };

export type StrengthRecordKind = "weight" | "reps" | "estimated";

export function estimateOneRepMax(set: StrengthSet): number {
  return set.weight * (1 + Math.min(set.reps, ESTIMATED_ONE_REP_MAX_REP_CAP) / 30);
}

function sameWeight(a: number, b: number): boolean {
  return Math.abs(a - b) < TOLERANCE;
}

function outranks(a: StrengthSet, b: StrengthSet): boolean {
  const difference = estimateOneRepMax(a) - estimateOneRepMax(b);
  if (Math.abs(difference) > TOLERANCE) return difference > 0;
  if (a.reps !== b.reps) return a.reps > b.reps;
  return a.weight > b.weight;
}

export function pickRecordSet(sets: StrengthSet[]): StrengthSet | null {
  let record: StrengthSet | null = null;
  for (const set of sets) {
    if (!(set.weight > 0) || !(set.reps > 0)) continue;
    if (!record || outranks(set, record)) record = set;
  }
  return record;
}

export function strengthRecordKind(candidate: StrengthSet, record: StrengthSet): StrengthRecordKind | null {
  if (!(candidate.weight > 0) || !(candidate.reps > 0)) return null;
  const beatsEstimate = estimateOneRepMax(candidate) - estimateOneRepMax(record) > TOLERANCE;
  const moreRepsAtRecordWeight = sameWeight(candidate.weight, record.weight) && candidate.reps > record.reps;
  if (!beatsEstimate && !moreRepsAtRecordWeight) return null;
  if (sameWeight(candidate.weight, record.weight)) return "reps";
  return candidate.weight > record.weight ? "weight" : "estimated";
}
