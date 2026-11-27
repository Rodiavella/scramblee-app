import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Skeleton } from "@/components/ui/Skeleton";

export function WorkoutFormSkeleton() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <View
        style={{ paddingTop: insets.top + 12 }}
        className="flex-row items-center gap-3 px-4 pb-3"
      >
        <Skeleton width={20} height={20} className="rounded-full" />
        <Skeleton width={140} height={20} />
      </View>

      <View className="flex-1 gap-6 px-4 py-2">
        <Skeleton width="70%" height={28} />

        <View className="gap-2">
          <Skeleton width="50%" height={12} />
          <View className="flex-row flex-wrap gap-2">
            {Array.from({ length: 7 }, (_, index) => (
              <Skeleton key={index} width={38} height={38} className="rounded-full" />
            ))}
          </View>
        </View>

        <View className="gap-3">
          {Array.from({ length: 2 }, (_, index) => (
            <View key={index} className="gap-2 rounded-md bg-card p-3">
              <Skeleton width="60%" height={16} />
              <Skeleton width="100%" height={14} />
              <Skeleton width="100%" height={14} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
