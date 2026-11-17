import { Check } from "lucide-react-native";
import { Pressable } from "react-native";
import { colors } from "@/theme/colors";

type CheckboxProps = {
  checked: boolean;
  onChange: (value: boolean) => void;
  invalid?: boolean;
  accessibilityLabel?: string;
};

export function Checkbox({ checked, onChange, invalid, accessibilityLabel }: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => onChange(!checked)}
      hitSlop={8}
      className="size-5 items-center justify-center rounded-xsm"
      style={{
        backgroundColor: checked ? colors.primary : "transparent",
        borderWidth: checked ? 0 : 1.5,
        borderColor: invalid ? colors.destructive : colors.input,
      }}
    >
      {checked && <Check size={14} color={colors.primaryForeground} strokeWidth={3} />}
    </Pressable>
  );
}
