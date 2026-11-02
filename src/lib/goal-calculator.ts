const KCAL_PER_KG_BODY_FAT = 7700;

export function weeklyChangeKg(dailyDeltaKcal: number): number {
  return (dailyDeltaKcal * 7) / KCAL_PER_KG_BODY_FAT;
}

export const DELTA_RANGE = { min: 0, max: 1000 };
