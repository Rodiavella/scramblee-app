export type WorkoutSession = {
  id: string;
  userId: string;
  workoutId: string | null;
  date: string;
  durationMin: number | null;
  createdAt: string;
};

export type WorkoutSessionSummary = WorkoutSession & {
  workout: { id: string; name: string } | null;
};
