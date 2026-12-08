import { useEffect } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { fontFamily } from "@/theme/typography";

type ToastProps = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  bottomInset: number;
  bottomOffset?: number;
};

export function Toast({ message, actionLabel, onAction, onDismiss, bottomInset, bottomOffset }: ToastProps) {
  useEffect(() => {
    const timeout = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timeout);
  }, [onDismiss]);

  return (
    <View
      className="absolute inset-x-4 flex-row items-center justify-between gap-3 rounded-md bg-foreground px-3 py-2.5"
      style={{ bottom: bottomOffset ?? bottomInset + 80 }}
    >
      <AppText variant="bodySm" color="background" numberOfLines={1} className="min-w-0 flex-1">
        {message}
      </AppText>
      {actionLabel && onAction && (
        <Pressable onPress={onAction}>
          <AppText variant="bodySm" color="background" style={{ fontFamily: fontFamily.bold }}>
            {actionLabel}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}
