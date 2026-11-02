import { Pressable } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { colors } from "@/theme/colors";

type Option<T extends string> = { value: T; label: string };

type OptionListSheetProps<T extends string> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: Option<T>[];
  value: T;
  onSelect: (value: T) => void;
};

/**
 * Generic single-select list inside a BottomSheet — the mobile stand-in
 * for the web's <select>/Select dropdown wherever there's no dedicated
 * picker component (activity type, muscle group filter, rest-seconds,
 * primary muscle group, sub-region, movement pattern).
 */
export function OptionListSheet<T extends string>({
  open,
  onOpenChange,
  options,
  value,
  onSelect,
}: OptionListSheetProps<T>) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => {
            onSelect(option.value);
            onOpenChange(false);
          }}
          className="py-2.5"
        >
          <AppText
            variant="bodyMd"
            style={{ color: option.value === value ? colors.primary : colors.foreground }}
          >
            {option.label}
          </AppText>
        </Pressable>
      ))}
    </BottomSheet>
  );
}
