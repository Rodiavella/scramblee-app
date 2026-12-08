import { addDays, daysBetweenDays, naiveDateTimeDay } from "@/lib/date-utils";
import { weeklyChangeKg } from "@/lib/goal-calculator";
import type { CheckIn } from "@/types/checkIn";
import type { UserGoal } from "@/types/userGoal";

export type WeightPoint = { day: Date; weight: number };

export type CheckInPoint = WeightPoint & { bodyFatPercent: number | null };

export type BodyFatPoint = { day: Date; value: number };

export type WeightEvolution = {
  start: Date;
  end: Date;
  actual: CheckInPoint[];
  bodyFat: BodyFatPoint[];
  planned: WeightPoint[];
  projection: WeightPoint[];
  expectedAtNextCheckIn: number | null;
};

function localDay(value: string): Date {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function checkInDay(checkIn: CheckIn): Date {
  return checkIn.onboarding ? localDay(checkIn.date) : naiveDateTimeDay(checkIn.date);
}

function plannedWeeklyRateKg(goal: UserGoal | null): number {
  if (goal == null || goal.tdeeAtStart == null) return 0;
  return weeklyChangeKg(goal.calorieGoal - goal.tdeeAtStart);
}

function goalInEffect(goals: UserGoal[], day: Date): UserGoal | null {
  let match: UserGoal | null = null;
  for (const goal of goals) {
    const start = localDay(goal.startDate);
    if (daysBetweenDays(start, day) < 0) continue;
    if (goal.endDate != null && daysBetweenDays(localDay(goal.endDate), day) >= 0) continue;
    if (match == null || new Date(goal.startDate) > new Date(match.startDate)) match = goal;
  }
  return match;
}

function plannedWeightAt(
  breakpoints: Date[],
  goals: UserGoal[],
  startWeight: number,
  day: Date,
): number {
  let weight = startWeight;
  for (let i = 0; i < breakpoints.length - 1; i++) {
    const segmentStart = breakpoints[i];
    if (daysBetweenDays(segmentStart, day) <= 0) break;
    const segmentEnd = daysBetweenDays(breakpoints[i + 1], day) < 0 ? day : breakpoints[i + 1];
    const days = daysBetweenDays(segmentStart, segmentEnd);
    weight += (plannedWeeklyRateKg(goalInEffect(goals, segmentStart)) * days) / 7;
  }
  return weight;
}

export function buildWeightEvolution(
  checkIns: CheckIn[],
  goals: UserGoal[],
  today: Date,
  daysUntilNextCheckIn: number | null,
  currentPaceKgPerWeek: number | null,
): WeightEvolution | null {
  const byDay = new Map<string, CheckInPoint>();
  for (const checkIn of checkIns) {
    const day = checkInDay(checkIn);
    const key = day.toDateString();
    const existing = byDay.get(key);
    if (existing == null || !checkIn.onboarding) byDay.set(key, { day, weight: checkIn.weight, bodyFatPercent: checkIn.bodyFatPercent });
  }
  const actual = [...byDay.values()].sort((a, b) => a.day.getTime() - b.day.getTime());
  if (actual.length === 0) return null;

  const start = actual[0].day;
  const last = actual[actual.length - 1].day;
  const projected = daysUntilNextCheckIn != null ? addDays(today, daysUntilNextCheckIn) : today;
  const end = daysBetweenDays(last, projected) > 0 ? projected : last;

  const goalStarts = goals
    .map((goal) => localDay(goal.startDate))
    .filter((day) => daysBetweenDays(start, day) > 0 && daysBetweenDays(day, end) > 0);
  const breakpoints = [start, ...goalStarts, end]
    .sort((a, b) => a.getTime() - b.getTime())
    .filter((day, index, list) => index === 0 || daysBetweenDays(list[index - 1], day) > 0);

  const startWeight = actual[0].weight;
  const planned =
    breakpoints.length > 1
      ? breakpoints.map((day) => ({ day, weight: plannedWeightAt(breakpoints, goals, startWeight, day) }))
      : [];

  const lastPoint = actual[actual.length - 1];
  const hasNextCheckIn = daysUntilNextCheckIn != null && daysBetweenDays(last, projected) > 0;
  const projectionRate = currentPaceKgPerWeek ?? plannedWeeklyRateKg(goalInEffect(goals, last));
  const expectedAtNextCheckIn = hasNextCheckIn
    ? lastPoint.weight + (projectionRate * daysBetweenDays(last, projected)) / 7
    : null;
  const projection =
    expectedAtNextCheckIn != null
      ? [lastPoint, { day: projected, weight: expectedAtNextCheckIn }]
      : [];

  const bodyFat = actual.flatMap((point) =>
    point.bodyFatPercent != null ? [{ day: point.day, value: point.bodyFatPercent }] : [],
  );

  return { start, end, actual, bodyFat, planned, projection, expectedAtNextCheckIn };
}
