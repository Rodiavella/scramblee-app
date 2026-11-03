import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";
import { Pedometer } from "expo-sensors";

/**
 * Thin wrapper over expo-sensors' Pedometer — the exact surface
 * StepsProvider needs, kept narrow and independent of expo-sensors' own
 * types on purpose.
 *
 * expo-sensors' Pedometer already has a full Android implementation for
 * isAvailableAsync/getPermissionsAsync/requestPermissionsAsync/
 * watchStepCount (confirmed by reading its own Kotlin source — it uses
 * the raw TYPE_STEP_COUNTER sensor and the ACTIVITY_RECOGNITION runtime
 * permission on both platforms already). The one thing it explicitly
 * doesn't support on Android is getStepCountAsync(start, end) — its
 * Kotlin throws "Getting step count for date range is not supported on
 * Android yet". That's the only function this file swaps per platform:
 * on Android it delegates to the local "StepsHistory" Expo Module
 * (modules/steps-history, backed by play-services-fitness's Recording
 * API), loaded via requireOptionalNativeModule so its absence (e.g.
 * still running in Expo Go on Android, where unpublished local modules
 * can't be linked) degrades to "unavailable" instead of crashing.
 *
 * StepsProvider.tsx needs zero changes for this — it only ever calls
 * the functions exported here, never anything platform-specific itself.
 */

export type StepCountResult = { steps: number };
export type PedometerPermissionStatus = "granted" | "denied" | "undetermined";
export type PedometerPermission = { status: PedometerPermissionStatus; canAskAgain: boolean };
export type PedometerSubscription = { remove: () => void };

type StepsHistoryModule = {
  isAvailableAsync: () => Promise<boolean>;
  getStepCountAsync: (startMillis: number, endMillis: number) => Promise<number>;
};

const StepsHistory = requireOptionalNativeModule<StepsHistoryModule>("StepsHistory");

function toPermission(response: { status: string; canAskAgain: boolean }): PedometerPermission {
  const status: PedometerPermissionStatus =
    response.status === "granted" ? "granted" : response.status === "denied" ? "denied" : "undetermined";
  return { status, canAskAgain: response.canAskAgain };
}

export async function isAvailableAsync(): Promise<boolean> {
  const sensorAvailable = await Pedometer.isAvailableAsync();
  if (!sensorAvailable) return false;
  if (Platform.OS === "android") {
    if (!StepsHistory) return false;
    return StepsHistory.isAvailableAsync();
  }
  return true;
}

export async function getPermissionsAsync(): Promise<PedometerPermission> {
  return toPermission(await Pedometer.getPermissionsAsync());
}

export async function requestPermissionsAsync(): Promise<PedometerPermission> {
  return toPermission(await Pedometer.requestPermissionsAsync());
}

export async function getStepCountAsync(start: Date, end: Date): Promise<StepCountResult> {
  if (Platform.OS === "android") {
    if (!StepsHistory) return { steps: 0 };
    const steps = await StepsHistory.getStepCountAsync(start.getTime(), end.getTime());
    return { steps };
  }
  return Pedometer.getStepCountAsync(start, end);
}

export function watchStepCount(callback: (result: StepCountResult) => void): PedometerSubscription {
  return Pedometer.watchStepCount(callback);
}
