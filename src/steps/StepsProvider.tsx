import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { getDailyMetricByDate, setSteps } from "@/api/dailyMetrics";
import { useAuth } from "@/auth/AuthContext";
import { dailyMetricQueryKey } from "@/hooks/dashboard/useTodayDailyMetric";
import { addDays, toDateOnlyString } from "@/lib/date-utils";
import * as pedometer from "./pedometer";
import { readBackfillLastRun, readPermissionGrantedAt, writeBackfillLastRun, writePermissionGrantedAt } from "./stepsStorage";

export type StepsStatus = "disabled" | "checking" | "unavailable" | "undetermined" | "denied" | "granted";

type StepsContextValue = {
  status: StepsStatus;
  todaySteps: number | null;
  requestPermission: () => void;
};

const StepsContext = createContext<StepsContextValue | null>(null);

const TODAY_SYNC_DEBOUNCE_MS = 5 * 60 * 1000;
const ROLLOVER_CHECK_INTERVAL_MS = 60 * 1000;
const BACKFILL_WINDOW_DAYS = 6;

function startOfDay(day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0);
}

function endOfDay(day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59);
}

/**
 * Global pedometer-backed step tracking — mounted once in (app)/_layout.tsx
 * so there's a single watchStepCount subscription and a single sync
 * routine, regardless of how many screens (Dashboard, Activities hub) show
 * "today's steps". See lib/pedometer.ts for why this talks to a narrow
 * wrapper instead of expo-sensors directly, and PROJECT context / the plan
 * for the full rationale (debounce, day-rollover flush, per-user backfill
 * bounded by when permission was granted on this device, at-most-once-
 * per-day backfill).
 */
export function StepsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [status, setStatusState] = useState<StepsStatus>("disabled");
  const [todaySteps, setTodayStepsState] = useState<number | null>(null);

  const statusRef = useRef<StepsStatus>("disabled");
  const todayStepsRef = useRef<number | null>(null);
  const trackedDayRef = useRef<string | null>(null);
  const baselineRef = useRef(0);
  const lastSyncedValueRef = useRef<number | null>(null);
  const lastSyncedAtRef = useRef(0);
  const subscriptionRef = useRef<pedometer.PedometerSubscription | null>(null);

  function setStatus(next: StepsStatus) {
    statusRef.current = next;
    setStatusState(next);
  }

  function setTodaySteps(next: number | null) {
    todayStepsRef.current = next;
    setTodayStepsState(next);
  }

  const userId = user?.id ?? null;
  const trackingEnabled = (user?.preference?.dailyStepsGoal ?? 0) > 0;

  // Only ever called for "today" as tracked by trackedDayRef at the moment
  // of the call — including the one-off flush of the day that's about to
  // end, right before the rollover handler rebaselines to the new day.
  // Historical backfill (runBackfillIfNeeded) talks to the API directly
  // instead, since it has its own vs.-backend comparison, not a debounce.
  async function syncDay(dateStr: string, steps: number, force: boolean) {
    if (steps === lastSyncedValueRef.current) return;
    if (!force && Date.now() - lastSyncedAtRef.current < TODAY_SYNC_DEBOUNCE_MS) return;

    try {
      await setSteps(steps, dateStr);
      lastSyncedValueRef.current = steps;
      lastSyncedAtRef.current = Date.now();
      void queryClient.invalidateQueries({ queryKey: dailyMetricQueryKey(dateStr) });
    } catch {
      // Best-effort — the next debounce tick, foreground event or rollover
      // flush will retry; a single failed sync is never surfaced as an
      // error (there's nowhere meaningful to show it).
    }
  }

  function startWatching() {
    subscriptionRef.current?.remove();
    subscriptionRef.current = pedometer.watchStepCount((result) => {
      const total = baselineRef.current + result.steps;
      setTodaySteps(total);
      const day = trackedDayRef.current;
      if (day) void syncDay(day, total, false);
    });
  }

  async function rebaseline(day: Date) {
    const dateStr = toDateOnlyString(day);
    trackedDayRef.current = dateStr;
    lastSyncedValueRef.current = null;
    lastSyncedAtRef.current = 0;
    const result = await pedometer.getStepCountAsync(startOfDay(day), new Date());
    baselineRef.current = result.steps;
    setTodaySteps(result.steps);
    void syncDay(dateStr, result.steps, true);
  }

  async function runBackfillIfNeeded(id: string) {
    const today = new Date();
    const todayStr = toDateOnlyString(today);
    if ((await readBackfillLastRun(id)) === todayStr) return;

    const grantedAt = await readPermissionGrantedAt(id);
    const grantedAtDay = grantedAt ? toDateOnlyString(grantedAt) : todayStr;

    for (let offset = 1; offset <= BACKFILL_WINDOW_DAYS; offset++) {
      const day = addDays(today, -offset);
      const dateStr = toDateOnlyString(day);
      if (dateStr < grantedAtDay) continue;

      try {
        const [backendMetric, deviceResult] = await Promise.all([
          getDailyMetricByDate(dateStr),
          pedometer.getStepCountAsync(startOfDay(day), endOfDay(day)),
        ]);
        if (backendMetric.steps == null || deviceResult.steps > backendMetric.steps) {
          await setSteps(deviceResult.steps, dateStr);
          void queryClient.invalidateQueries({ queryKey: dailyMetricQueryKey(dateStr) });
        }
      } catch {
        // Best-effort per day — one failing day shouldn't block the rest
        // of the window; a future app open (still within the 7-day Core
        // Motion window) gets another chance.
      }
    }

    await writeBackfillLastRun(id, todayStr);
  }

  async function startTracking(id: string) {
    if (!(await readPermissionGrantedAt(id))) {
      await writePermissionGrantedAt(id, new Date());
    }
    await rebaseline(new Date());
    startWatching();
    void runBackfillIfNeeded(id);
  }

  function requestPermission() {
    if (!userId) return;
    void (async () => {
      const permission = await pedometer.requestPermissionsAsync();
      setStatus(permission.status);
      if (permission.status === "granted") await startTracking(userId);
    })();
  }

  useEffect(() => {
    if (!userId || !trackingEnabled) {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      return;
    }

    void (async () => {
      setStatus("checking");
      const available = await pedometer.isAvailableAsync();
      if (!available) {
        setStatus("unavailable");
        return;
      }
      const permission = await pedometer.getPermissionsAsync();
      setStatus(permission.status);
      if (permission.status === "granted") await startTracking(userId);
    })();

    return () => {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, trackingEnabled]);

  useEffect(() => {
    if (!userId || !trackingEnabled) return;
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        if (statusRef.current === "granted") {
          void rebaseline(new Date()).then(startWatching);
        }
        return;
      }
      if (nextState === "background" || nextState === "inactive") {
        const day = trackedDayRef.current;
        const steps = todayStepsRef.current;
        if (day && steps != null) void syncDay(day, steps, true);
      }
    });
    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, trackingEnabled]);

  useEffect(() => {
    if (!userId || !trackingEnabled) return;
    const interval = setInterval(() => {
      if (statusRef.current !== "granted") return;
      const currentDay = toDateOnlyString(new Date());
      const previousDay = trackedDayRef.current;
      if (previousDay && previousDay !== currentDay) {
        const previousTotal = todayStepsRef.current;
        void (async () => {
          if (previousTotal != null) await syncDay(previousDay, previousTotal, true);
          await rebaseline(new Date());
          startWatching();
        })();
      }
    }, ROLLOVER_CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, trackingEnabled]);

  const value = useMemo<StepsContextValue>(
    () => ({
      status: trackingEnabled ? status : "disabled",
      todaySteps: trackingEnabled ? todaySteps : null,
      requestPermission,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [status, todaySteps, trackingEnabled],
  );

  return <StepsContext.Provider value={value}>{children}</StepsContext.Provider>;
}

export function useSteps() {
  const ctx = useContext(StepsContext);
  if (!ctx) throw new Error("useSteps must be used within a StepsProvider");
  return ctx;
}
