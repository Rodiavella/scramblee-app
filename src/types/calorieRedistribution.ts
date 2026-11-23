export type CalorieRedistributionSuggestion =
  | { suggested: false }
  | {
      suggested: true;
      sourceDate: string;
      deviationKcal: number;
      daysAvailable: number;
      daysToSpread: number;
      baseGoalKcal: number;
      perDayDeltaKcal: number;
      adjustedGoalKcal: number;
      uncompensatedKcal: number;
      floorKcal: number;
      ceilingKcal: number;
      alreadyDecided: boolean;
    };

export type ActiveCalorieRedistribution = {
  id: string;
  sourceDate: string;
  daysToSpread: number;
  perDayDeltaKcal: number;
} | null;
