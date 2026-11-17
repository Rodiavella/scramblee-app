import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";
import { Pedometer } from "expo-sensors";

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
