import * as SecureStore from "expo-secure-store";

function backfillLastRunKey(userId: string): string {
  return `scramblee_steps_backfill_last_run_${userId}`;
}

export async function readBackfillLastRun(userId: string): Promise<string | null> {
  return SecureStore.getItemAsync(backfillLastRunKey(userId));
}

export async function writeBackfillLastRun(userId: string, dateOnly: string): Promise<void> {
  await SecureStore.setItemAsync(backfillLastRunKey(userId), dateOnly);
}
