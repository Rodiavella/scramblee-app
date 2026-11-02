/**
 * Trimmed — the dashboard only needs the count (workouts.length) for the
 * "planned" side of WeeklyWorkoutsCard. Other fields (daysOfWeek, exercise
 * list, etc.) exist on the API but weren't verified for this round; add
 * them when a screen actually needs them.
 */
export type Workout = {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
};
