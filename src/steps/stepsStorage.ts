import * as SecureStore from "expo-secure-store";

function permissionGrantedAtKey(userId: string): string {
  return `scramblee_steps_permission_granted_at_${userId}`;
}

function backfillLastRunKey(userId: string): string {
  return `scramblee_steps_backfill_last_run_${userId}`;
}

export async function readPermissionGrantedAt(userId: string): Promise<Date | null> {
  const raw = await SecureStore.getItemAsync(permissionGrantedAtKey(userId));
  return raw ? new Date(raw) : null;
}

export async function writePermissionGrantedAt(userId: string, grantedAt: Date): Promise<void> {
  await SecureStore.setItemAsync(permissionGrantedAtKey(userId), grantedAt.toISOString());
}

export async function readBackfillLastRun(userId: string): Promise<string | null> {
  return SecureStore.getItemAsync(backfillLastRunKey(userId));
}

export async function writeBackfillLastRun(userId: string, dateOnly: string): Promise<void> {
  await SecureStore.setItemAsync(backfillLastRunKey(userId), dateOnly);
}
