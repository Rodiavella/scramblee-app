import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/colors";

type SegmentedControlProps<T extends string> = {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

/** Ported from fitmate-frontend's components/onboarding/segmented-
 * control.tsx — a 2-(or more)-way toggle, used by the bodyFat screen's
 * "Já sei meu %" / "Calcular pelas dobras" switch. */
export function SegmentedControl<T extends string>({ value, options, onChange }: SegmentedControlProps<T>) {
  return (
    <View className="flex-row rounded-md bg-muted p-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            className="flex-1 items-center justify-center rounded-sm py-2"
            style={{ backgroundColor: selected ? colors.foreground : "transparent" }}
          >
            <AppText variant="label" color={selected ? "background" : "mutedForeground"} style={{ textAlign: "center" }}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
