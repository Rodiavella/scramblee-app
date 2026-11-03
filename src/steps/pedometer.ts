import { Pedometer } from "expo-sensors";

/**
 * Thin wrapper over expo-sensors' Pedometer — the exact surface
 * StepsProvider needs, kept narrow and independent of expo-sensors' own
 * types on purpose. Phase 2 (Android) swaps this module's implementation
 * for one backed by a local Expo Module (play-services-fitness's
 * Recording API) behind the same shape, without touching StepsProvider
 * itself — Android's permission/subscription shapes won't match Expo's
 * exactly, so this file owns the translation, not the caller.
 */

export type StepCountResult = { steps: number };
export type PedometerPermissionStatus = "granted" | "denied" | "undetermined";
export type PedometerPermission = { status: PedometerPermissionStatus; canAskAgain: boolean };
export type PedometerSubscription = { remove: () => void };

function toPermission(response: { status: string; canAskAgain: boolean }): PedometerPermission {
  const status: PedometerPermissionStatus =
    response.status === "granted" ? "granted" : response.status === "denied" ? "denied" : "undetermined";
  return { status, canAskAgain: response.canAskAgain };
}

export function isAvailableAsync(): Promise<boolean> {
  return Pedometer.isAvailableAsync();
}

export async function getPermissionsAsync(): Promise<PedometerPermission> {
  return toPermission(await Pedometer.getPermissionsAsync());
}

export async function requestPermissionsAsync(): Promise<PedometerPermission> {
  return toPermission(await Pedometer.requestPermissionsAsync());
}

export function getStepCountAsync(start: Date, end: Date): Promise<StepCountResult> {
  return Pedometer.getStepCountAsync(start, end);
}

export function watchStepCount(callback: (result: StepCountResult) => void): PedometerSubscription {
  return Pedometer.watchStepCount(callback);
}
