import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Skeleton } from "@/components/ui/Skeleton";

export function StepScreenSkeleton() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background px-5 gap-6" style={{ paddingTop: insets.top + 16 }}>
      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Skeleton width={32} height={32} className="rounded-full" />
          <Skeleton width={90} height={12} />
          <View className="size-8" />
        </View>
        <Skeleton width="100%" height={4} className="rounded-full" />
      </View>

      <View className="gap-2">
        <Skeleton width="70%" height={26} />
        <Skeleton width="90%" height={14} />
      </View>

      <View className="flex-1 gap-4">
        <Skeleton width="100%" height={56} />
        <Skeleton width="100%" height={56} />
        <Skeleton width="100%" height={56} />
      </View>

      <Skeleton
        width="100%"
        height={48}
        className="rounded-full"
        style={{ marginBottom: insets.bottom + 24 }}
      />
    </View>
  );
}
