import { View } from "react-native";
import { Skeleton } from "@/components/ui/Skeleton";

const TITLE_WIDTHS: `${number}%`[] = ["70%", "55%", "80%", "60%"];

type ListRowsSkeletonProps = {
  count?: number;
  leadingCircle?: boolean;
  showTag?: boolean;
  divider?: "bottom" | "top-except-first";
};

export function ListRowsSkeleton({
  count = 4,
  leadingCircle = false,
  showTag = false,
  divider = "bottom",
}: ListRowsSkeletonProps) {
  return (
    <View>
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          className={[
            "flex-row items-center gap-3 py-3",
            divider === "bottom" && index < count - 1
              ? "border-b border-border"
              : "",
            divider === "top-except-first" && index > 0
              ? "border-t border-border"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {leadingCircle && <Skeleton width={24} height={24} className="rounded-full" />}
          <View className="min-w-0 flex-1 gap-1.5">
            <Skeleton width={TITLE_WIDTHS[index % TITLE_WIDTHS.length]} height={14} />
            {showTag ? (
              <Skeleton width={72} height={16} className="rounded-full" />
            ) : (
              <Skeleton width="40%" height={12} />
            )}
          </View>
        </View>
      ))}
    </View>
  );
}
