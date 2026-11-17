import { useState } from "react";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { colors } from "@/theme/colors";

type SelectFieldProps<T extends string> = {
  label: string;
  value: T | null;
  placeholder: string;
  options: { value: T; label: string }[];
  onSelect: (value: T) => void;
  fallbackValue: T;
  error?: string;
};

/**
 * Label + Pressable trigger + OptionListSheet, bundled — the mobile
 * stand-in for the web's OnboardingSelect, used by onboarding's
 * bodyFatMethod/skinfoldProtocol/paceTarget/targetDuration fields (and
 * matches the inline pattern checkIn's weekday/frequency fields already
 * used before this was extracted).
 */
export function SelectField<T extends string>({
  label,
  value,
  placeholder,
  options,
  onSelect,
  fallbackValue,
  error,
}: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((option) => option.value === value)?.label;

  return (
    <View className="gap-1.5">
      <AppText variant="label" color="mutedForeground">
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        className={[
          "flex-row items-center justify-between rounded-md border px-3 py-2.5",
          error ? "border-destructive" : "border-input",
        ].join(" ")}
      >
        <AppText variant="bodyMd" color={selectedLabel ? "foreground" : "mutedForeground"}>
          {selectedLabel ?? placeholder}
        </AppText>
        <ChevronDown size={18} color={colors.mutedForeground} />
      </Pressable>
      {error && (
        <AppText variant="caption" color="destructive">
          {error}
        </AppText>
      )}
      <OptionListSheet
        open={open}
        onOpenChange={setOpen}
        options={options}
        value={value ?? fallbackValue}
        onSelect={onSelect}
      />
    </View>
  );
}
