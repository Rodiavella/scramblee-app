export type WeeklyBalanceDay = {
  date: string;
  consumed: number;
  expenditure: number | null;
  balance: number | null;
  hasRecord: boolean;
};

export type WeeklyBalance = {
  days: WeeklyBalanceDay[];
};
