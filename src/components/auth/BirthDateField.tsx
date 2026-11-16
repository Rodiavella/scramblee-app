import { useState } from "react";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Calendar } from "lucide-react-native";
import { Platform, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { useLocale } from "@/i18n";
import { formatBirthDateDisplay, maxAdultBirthDate, minBirthDate } from "@/lib/birth-date";
import { colors } from "@/theme/colors";

type BirthDateFieldProps = {
  label: string;
  value: Date | null;
  onChange: (date: Date) => void;
  error?: string;
};

/**
 * Native wheel/spinner date picker for birth date, replacing the typed
 * "DD/MM/AAAA" masked field. `maximumDate` is pinned to exactly 18
 * years ago (maxAdultBirthDate) so an underage date can't even be
 * scrolled to — age is enforced by construction here; the backend
 * still re-validates independently at registration time regardless.
 *
 * Android always opens its own native dialog (DateTimePickerAndroid.
 * open — imperative, no way to embed it inline). iOS renders the
 * spinner inline inside a BottomSheet with a confirm button, since
 * iOS's `display: "spinner"` component can live directly in the view
 * tree instead of only as a system dialog.
 */
export function BirthDateField({ label, value, onChange, error }: BirthDateFieldProps) {
  const { t } = useLocale();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftDate, setDraftDate] = useState<Date>(value ?? maxAdultBirthDate());

  const maximumDate = maxAdultBirthDate();
  const minimumDate = minBirthDate();

  function openPicker() {
    const initialDate = value ?? maxAdultBirthDate();

    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: initialDate,
        mode: "date",
        display: "spinner",
        maximumDate,
        minimumDate,
        onChange: (event, date) => {
          if (event.type === "set" && date) onChange(date);
        },
      });
      return;
    }

    setDraftDate(initialDate);
    setSheetOpen(true);
  }

  return (
    <View className="gap-1.5">
      <AppText variant="label" color="mutedForeground">
        {label}
      </AppText>
      <Pressable
        onPress={openPicker}
        className={[
          "flex-row items-center justify-between rounded-md border px-3 py-2.5",
          error ? "border-destructive" : "border-input",
        ].join(" ")}
      >
        <AppText variant="bodyMd" color={value ? "foreground" : "mutedForeground"}>
          {value ? formatBirthDateDisplay(value) : t("register.birthDateEmptyLabel")}
        </AppText>
        <Calendar size={18} color={colors.mutedForeground} />
      </Pressable>
      {error && (
        <AppText variant="caption" color="destructive">
          {error}
        </AppText>
      )}

      {Platform.OS === "ios" && (
        <BottomSheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <AppText variant="headingMd">{label}</AppText>
          <DateTimePicker
            value={draftDate}
            mode="date"
            display="spinner"
            maximumDate={maximumDate}
            minimumDate={minimumDate}
            onChange={(_, date) => {
              if (date) setDraftDate(date);
            }}
          />
          <Button
            label={t("common.done")}
            onPress={() => {
              onChange(draftDate);
              setSheetOpen(false);
            }}
          />
        </BottomSheet>
      )}
    </View>
  );
}
