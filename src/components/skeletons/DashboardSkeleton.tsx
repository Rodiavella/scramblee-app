import { View } from "react-native";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

export function DashboardSkeleton() {
  return (
    <View className="gap-4">
      <Card className="gap-4">
        <View className="flex-row items-center justify-between gap-3">
          <Skeleton width="40%" height={12} />
          <Skeleton width={90} height={28} className="rounded-full" />
        </View>
        <Skeleton width="55%" height={32} />
        <Skeleton width="100%" height={8} className="rounded-full" />
        <View className="flex-row justify-between">
          <Skeleton width="30%" height={12} />
          <Skeleton width="30%" height={12} />
        </View>
      </Card>

      <Card className="gap-4">
        <Skeleton width="45%" height={12} />
        <View className="flex-row justify-between">
          {[0, 1, 2].map((index) => (
            <View key={index} className="items-center gap-2">
              <Skeleton width={64} height={64} className="rounded-full" />
              <Skeleton width={48} height={10} />
            </View>
          ))}
        </View>
      </Card>

      <View className="flex-row gap-4">
        {[0, 1].map((index) => (
          <Card key={index} className="flex-1 gap-3">
            <Skeleton width="60%" height={12} />
            <Skeleton width="40%" height={24} />
            <Skeleton width="100%" height={8} className="rounded-full" />
          </Card>
        ))}
      </View>

      <Card className="gap-3">
        <Skeleton width="55%" height={16} />
        <View className="gap-2">
          <Skeleton width="100%" height={14} />
          <Skeleton width="70%" height={12} />
        </View>
      </Card>
    </View>
  );
}
