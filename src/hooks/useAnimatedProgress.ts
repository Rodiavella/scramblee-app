import { useEffect, useState } from "react";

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
