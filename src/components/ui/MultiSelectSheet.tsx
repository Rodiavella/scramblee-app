import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { colors } from "@/theme/colors";

type Option = { value: string; label: string };

type MultiSelectSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  doneLabel: string;
};

/** Ported from fitmate-frontend's components/ui/multi-select.tsx —
 * checkbox list + "Done (N)" inside a BottomSheet instead of a popover. */
export function MultiSelectSheet({
  open,
  onOpenChange,
  options,
  selected,
  onChange,
  doneLabel,
}: MultiSelectSheetProps) {
  function toggle(value: string) {
    onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange}>
      {options.map((option) => {
        const checked = selected.includes(option.value);
        return (
          <Pressable
            key={option.value}
            onPress={() => toggle(option.value)}
            className="flex-row items-center gap-3 py-2.5"
          >
            <View
              className="size-5 items-center justify-center rounded-full"
              style={{
                backgroundColor: checked ? colors.primary : "transparent",
                borderWidth: checked ? 0 : 1,
                borderColor: colors.border,
              }}
            >
              {checked && <Check size={12} color={colors.primaryForeground} />}
            </View>
            <AppText variant="bodyMd">{option.label}</AppText>
          </Pressable>
        );
      })}
      <Button label={doneLabel} onPress={() => onOpenChange(false)} />
    </BottomSheet>
  );
}
