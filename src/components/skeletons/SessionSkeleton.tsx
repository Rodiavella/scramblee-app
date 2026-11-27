import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Skeleton } from "@/components/ui/Skeleton";

export function SessionSkeleton() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <View
        style={{ paddingTop: insets.top + 12 }}
        className="items-center gap-1 px-4 pb-3"
      >
        <Skeleton width={160} height={16} />
        <Skeleton width={90} height={28} />
      </View>

      <View className="flex-1 gap-3 px-4">
        {Array.from({ length: 3 }, (_, index) => (
          <View key={index} className="gap-2 rounded-md bg-card p-3">
            <Skeleton width="55%" height={16} />
            <Skeleton width="100%" height={14} />
            <Skeleton width="100%" height={14} />
          </View>
        ))}
      </View>
    </View>
  );
}
