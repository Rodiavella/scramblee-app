import { useEffect, useState } from "react";

/**
 * Ported verbatim from fitmate-frontend's hooks/use-animated-progress.ts —
 * pure React, no DOM involved, so no RN-specific change needed here. This
 * decides WHICH number to show at any point (jump straight to `value` if
 * nothing actually changed since last seen under this key — e.g. a tab
 * switch — otherwise hold the old value for one frame before updating, so
 * whatever drives the visual transition has something to animate from).
 * The actual width animation itself is RN-specific and lives in the
 * component using this hook (see MetricMiniCard), same as on web, where
 * ProgressBar itself has no animation logic and the caller supplies the
 * CSS transition class.
 */
const lastValues = new Map<string, number>();

export function useAnimatedProgress(key: string, value: number): number {
  const [display, setDisplay] = useState(() => {
    const last = lastValues.get(key);
    return last === value ? value : (last ?? 0);
  });

  useEffect(() => {
    const last = lastValues.get(key);
    if (last === value) return;
    const raf = requestAnimationFrame(() => {
      lastValues.set(key, value);
      setDisplay(value);
    });
    return () => cancelAnimationFrame(raf);
  }, [key, value]);

  return display;
}
