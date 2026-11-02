import { View } from "react-native";

type ProgressBarProps = {
  value: number;
  goal: number | null | undefined;
  indicatorClassName: string;
  className?: string;
};

export function ProgressBar({
  value,
  goal,
  indicatorClassName,
  className,
}: ProgressBarProps) {
  const progress = goal ? Math.min(Math.max(value / goal, 0), 1) : 0;

  return (
    <View
      className={["h-2 w-full overflow-hidden rounded-full bg-muted", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      <View
        className={["h-full rounded-full", indicatorClassName].join(" ")}
        style={{ width: `${progress * 100}%` }}
      />
    </View>
  );
}
