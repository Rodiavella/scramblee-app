export type ActivityType =
  | "RUNNING"
  | "CYCLING"
  | "SWIMMING"
  | "STAIRS"
  | "CLIMBING"
  | "PILATES"
  | "YOGA"
  | "OTHER";

export type Activity = {
  id: string;
  userId: string;
  type: ActivityType;
  durationMin: number;
  distance: number | null;
  floors: number | null;
  caloriesBurned: number | null;
  intensity: number | null;
  date: string;
};
