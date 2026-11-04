import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Activity as ActivityIcon,
  Bike,
  ChevronDown,
  MountainSnow,
  PersonStanding,
  Sparkles,
  Waves,
  Footprints,
} from "lucide-react-native";
import { Pressable, TextInput, View } from "react-native";
import { useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { IntensitySlider } from "@/components/ui/IntensitySlider";
import { NUMERIC_KEYBOARD_ACCESSORY_ID } from "@/components/ui/NumericKeyboardAccessory";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { ApiError } from "@/api/client";
import { createActivity } from "@/api/activities";
import { ACTIVITY_MEASUREMENT_BY_TYPE, ACTIVITY_TYPE_OPTIONS } from "@/lib/activity-constants";
import { parseDecimalInput, sanitizeDecimalInput, sanitizeIntegerInput } from "@/lib/decimal-input";
import { isSameDay, toDateOnlyString } from "@/lib/date-utils";
import { useLocale } from "@/i18n";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";
import type { ActivityType } from "@/types/activity";
import type { TranslationKey } from "@/i18n/translate";

const ACTIVITY_TYPE_ICON: Record<ActivityType, typeof ActivityIcon> = {
  RUNNING: Footprints,
  CYCLING: Bike,
  SWIMMING: Waves,
  STAIRS: ActivityIcon,
  CLIMBING: MountainSnow,
  PILATES: PersonStanding,
  OTHER: Sparkles,
};

const BASE_MET: Record<ActivityType, number> = {
  RUNNING: 8,
  CYCLING: 6,
  SWIMMING: 6,
  STAIRS: 8,
  CLIMBING: 7,
  PILATES: 4,
  OTHER: 5,
};

function intensityMultiplier(intensity: number): number {
  return 0.6 + intensity * 0.08;
}

function intensityLabelKey(intensity: number): TranslationKey {
  if (intensity <= 3) return "activities.registerActivity.intensityLight";
  if (intensity <= 6) return "activities.registerActivity.intensityModerate";
  if (intensity <= 8) return "activities.registerActivity.intensityIntense";
  return "activities.registerActivity.intensityMax";
}

type RegisterActivityModalProps = {
  open: boolean;
  day: Date;
  onOpenChange: (open: boolean) => void;
  onActivityCreated: () => void;
};

/** Ported from fitmate-frontend's components/activities/register-activity-modal.tsx. */
export function RegisterActivityModal({ open, day, onOpenChange, onActivityCreated }: RegisterActivityModalProps) {
  const { user } = useAuth();
  const { t } = useLocale();
  const [type, setType] = useState<ActivityType>("RUNNING");
  const [typeSheetOpen, setTypeSheetOpen] = useState(false);
  const [duration, setDuration] = useState("30");
  const [distance, setDistance] = useState("");
  const [floors, setFloors] = useState("");
  const [intensity, setIntensity] = useState(6);
  const [manualOverride, setManualOverride] = useState(false);
  const [caloriesOverride, setCaloriesOverride] = useState("");

  const mutation = useMutation({
    mutationFn: createActivity,
    onSuccess: () => {
      onActivityCreated();
      handleClose();
    },
  });

  function resetForm() {
    setType("RUNNING");
    setDuration("30");
    setDistance("");
    setFloors("");
    setIntensity(6);
    setManualOverride(false);
    setCaloriesOverride("");
    mutation.reset();
  }

  function handleClose() {
    onOpenChange(false);
    resetForm();
  }

  const durationNumber = Number(duration) || 0;
  const canSubmit = durationNumber > 0 && (!manualOverride || caloriesOverride !== "");
  const measurement = ACTIVITY_MEASUREMENT_BY_TYPE[type];

  const estimatedCalories =
    user && durationNumber > 0
      ? Math.round(BASE_MET[type] * intensityMultiplier(intensity) * user.weight * (durationNumber / 60))
      : null;

  function handleSubmit() {
    if (!canSubmit) return;
    mutation.mutate({
      type,
      durationMin: durationNumber,
      distance: measurement === "distance" && distance ? parseDecimalInput(distance) : undefined,
      floors: measurement === "floors" && floors ? Number(floors) : undefined,
      intensity,
      caloriesBurned: manualOverride && caloriesOverride ? Number(caloriesOverride) : undefined,
      date: isSameDay(day, new Date()) ? undefined : toDateOnlyString(day),
    });
  }

  if (!open) return null;

  return (
    <BottomSheet open onOpenChange={(next) => (next ? onOpenChange(next) : handleClose())}>
      <AppText variant="headingMd">{t("activities.registerActivity.title")}</AppText>

      <View className="gap-1.5">
        <AppText variant="label">{t("activities.registerActivity.typeLabel")}</AppText>
        <Pressable
          onPress={() => setTypeSheetOpen(true)}
          className="flex-row items-center gap-2 rounded-md border border-input px-3 py-2.5"
        >
          {(() => {
            const Icon = ACTIVITY_TYPE_ICON[type];
            return <Icon size={16} color={colors.foreground} />;
          })()}
          <AppText variant="bodyMd" className="flex-1">
            {t(`activityType.${type}`)}
          </AppText>
          <ChevronDown size={16} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1 gap-1">
          <AppText variant="label">{t("activities.registerActivity.durationLabel")}</AppText>
          <View className="flex-row items-baseline gap-1.5 self-start rounded-md border border-input px-2 py-1">
            <TextInput
              keyboardType="number-pad"
              inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
              value={duration}
              onChangeText={(text) => {
                const next = sanitizeIntegerInput(text);
                if (next !== null) setDuration(next);
              }}
              style={[textStyles.numberMd, { color: colors.foreground, width: 48 }]}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("activities.registerActivity.durationUnit")}
            </AppText>
          </View>
        </View>

        {measurement === "distance" && (
          <View className="flex-1 gap-1">
            <AppText variant="label">{t("activities.registerActivity.distanceLabel")}</AppText>
            <View className="flex-row items-baseline gap-1.5 self-start rounded-md border border-input px-2 py-1">
              <TextInput
                keyboardType="decimal-pad"
                inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                value={distance}
                onChangeText={(text) => {
                  const next = sanitizeDecimalInput(text);
                  if (next !== null) setDistance(next);
                }}
                style={[textStyles.numberMd, { color: colors.foreground, width: 48 }]}
              />
              <AppText variant="caption" color="mutedForeground">
                {t("activities.registerActivity.distanceUnit")}
              </AppText>
            </View>
          </View>
        )}

        {measurement === "floors" && (
          <View className="flex-1 gap-1">
            <AppText variant="label">{t("activities.registerActivity.floorsLabel")}</AppText>
            <View className="self-start rounded-md border border-input px-2 py-1">
              <TextInput
                keyboardType="number-pad"
                inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
                value={floors}
                onChangeText={(text) => {
                  const next = sanitizeIntegerInput(text);
                  if (next !== null) setFloors(next);
                }}
                style={[textStyles.numberMd, { color: colors.foreground, width: 48 }]}
              />
            </View>
          </View>
        )}
      </View>

      <View className="gap-1.5">
        <View className="flex-row items-center justify-between">
          <AppText variant="label">{t("activities.registerActivity.intensityLabel")}</AppText>
          <AppText variant="bodySm">
            {intensity} · {t(intensityLabelKey(intensity))}
          </AppText>
        </View>
        <IntensitySlider value={intensity} onChange={setIntensity} min={1} max={10} />
      </View>

      {!manualOverride ? (
        <View className="flex-row items-center justify-between rounded-md bg-muted p-3">
          <View className="gap-0.5">
            <AppText variant="caption" color="mutedForeground">
              {t("activities.registerActivity.estimateLabel")}
            </AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("activities.registerActivity.estimateNote")}
            </AppText>
          </View>
          <AppText variant="numberMd">≈ {estimatedCalories ?? "—"}</AppText>
        </View>
      ) : (
        <View className="gap-1">
          <AppText variant="label">{t("activities.registerActivity.manualCaloriesLabel")}</AppText>
          <View className="self-start rounded-md border border-input px-2 py-1">
            <TextInput
              keyboardType="number-pad"
              inputAccessoryViewID={NUMERIC_KEYBOARD_ACCESSORY_ID}
              value={caloriesOverride}
              onChangeText={(text) => {
                const next = sanitizeIntegerInput(text);
                if (next !== null) setCaloriesOverride(next);
              }}
              style={[textStyles.numberMd, { color: colors.foreground, width: 80 }]}
            />
          </View>
        </View>
      )}

      <Pressable onPress={() => setManualOverride((value) => !value)} className="self-start">
        <AppText variant="caption" color="mutedForeground" style={{ textDecorationLine: "underline" }}>
          {t(manualOverride ? "activities.registerActivity.backToEstimate" : "activities.registerActivity.watchDifferentLink")}
        </AppText>
      </Pressable>

      {mutation.error && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {mutation.error instanceof ApiError ? mutation.error.message : t("activities.registerActivity.genericError")}
        </AppText>
      )}

      <Button
        label={mutation.isPending ? t("activities.registerActivity.saving") : t("activities.registerActivity.save")}
        disabled={!canSubmit || mutation.isPending}
        onPress={handleSubmit}
      />

      <OptionListSheet
        open={typeSheetOpen}
        onOpenChange={setTypeSheetOpen}
        options={ACTIVITY_TYPE_OPTIONS.map((option) => ({ value: option.value, label: t(`activityType.${option.value}`) }))}
        value={type}
        onSelect={setType}
      />
    </BottomSheet>
  );
}
