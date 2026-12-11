import { useState } from "react";
import { router } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Info } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { TextField } from "@/components/ui/TextField";
import { OptionGroup, type OptionItem } from "@/components/onboarding/OptionCard";
import { MeasurementStepShell } from "@/components/measurements/MeasurementStepShell";
import { InfoTip } from "@/components/ui/InfoTip";
import { ApiError } from "@/api/client";
import { saveOnboardingMeasurements, type OnboardingMeasurementsPayload } from "@/api/checkIns";
import { updatePreference } from "@/api/users";
import { ME_QUERY_KEY, useAuth } from "@/auth/AuthContext";
import { useLatestCheckIn } from "@/hooks/dashboard/useLatestCheckIn";
import { MEASUREMENTS_FLOW_DONE_STEP } from "@/hooks/useOnboardingStatus";
import { useLocale } from "@/i18n";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput } from "@/lib/decimal-input";
import {
  addDays,
  daysUntilNextCheckIn,
  MIN_CHECK_IN_INTERVAL_DAYS,
  naiveDateTimeDay,
} from "@/lib/date-utils";
import { formatFullDayDate } from "@/lib/locale";
import {
  TAPE_FIELD_HINT_KEY,
  TAPE_FIELD_LABEL_KEY,
  TAPE_LIMB_FIELDS,
  TAPE_TRUNK_FIELDS,
  type TapeField,
} from "@/lib/tape-fields";
import { colors } from "@/theme/colors";
import type { User } from "@/types/user";

type FlowStep = "m1" | "m2" | "m3" | "final";
type MeasurementMode = "TAPE" | "NONE";
type Frequency = "EVERY_CHECKIN" | "EVERY_15_DAYS" | "MONTHLY";

const FREQUENCY_OPTIONS: { value: Frequency }[] = [
  { value: "EVERY_CHECKIN" },
  { value: "EVERY_15_DAYS" },
  { value: "MONTHLY" },
];

const FREQUENCY_THRESHOLD_DAYS: Record<Frequency, number> = {
  EVERY_CHECKIN: MIN_CHECK_IN_INTERVAL_DAYS,
  EVERY_15_DAYS: MIN_CHECK_IN_INTERVAL_DAYS * 2,
  MONTHLY: MIN_CHECK_IN_INTERVAL_DAYS * 4,
};

export default function MeasurementsFlowScreen() {
  const auth = useAuth();
  const user = auth.user;
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<FlowStep>("m1");
  const [mode, setMode] = useState<MeasurementMode | null>(null);
  const [frequency, setFrequency] = useState<Frequency>("EVERY_15_DAYS");
  const [frequencySheetOpen, setFrequencySheetOpen] = useState(false);
  const [finalNote, setFinalNote] = useState<string | null>(null);
  const [tapeValues, setTapeValues] = useState<Partial<Record<TapeField, string>>>({});
  const [showHowTo, setShowHowTo] = useState(false);

  const latestCheckInQuery = useLatestCheckIn(!!user);

  const checkInWeekday = user?.preference?.checkInWeekday ?? null;
  const lastCheckInDate =
    latestCheckInQuery.data && !latestCheckInQuery.data.onboarding
      ? naiveDateTimeDay(latestCheckInQuery.data.date)
      : null;

  function nextCheckInDate(thresholdDays: number): Date | null {
    if (!checkInWeekday) return null;
    const days = daysUntilNextCheckIn(lastCheckInDate, checkInWeekday, thresholdDays);
    return addDays(new Date(), days);
  }

  const logNowDate = nextCheckInDate(FREQUENCY_THRESHOLD_DAYS[frequency]);
  const finishWithoutLoggingDate = nextCheckInDate(MIN_CHECK_IN_INTERVAL_DAYS);

  const m1Mutation = useMutation({
    mutationFn: () => updatePreference({ measurementFrequency: "NEVER" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      setFinalNote(null);
      setStep("final");
    },
  });

  const m2FinishMutation = useMutation({
    mutationFn: () => updatePreference({ measurementFrequency: frequency }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      setFinalNote(
        finishWithoutLoggingDate
          ? t("measurementsFlow.final.noteMeasurementsStartAt", {
              day: formatFullDayDate(finishWithoutLoggingDate, locale),
            })
          : null,
      );
      setStep("final");
    },
  });

  const m2LogNowMutation = useMutation({
    mutationFn: () => updatePreference({ measurementFrequency: frequency }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      setStep("m3");
    },
  });

  const m3Mutation = useMutation({
    mutationFn: async () => {
      const payload: OnboardingMeasurementsPayload = {};
      for (const field of [...TAPE_TRUNK_FIELDS, ...TAPE_LIMB_FIELDS]) {
        const raw = tapeValues[field];
        if (raw) payload[field] = parseDecimalInput(raw);
      }
      if (Object.keys(payload).length > 0) {
        await saveOnboardingMeasurements(payload);
      }
    },
    onSuccess: () => {
      setFinalNote(t("measurementsFlow.final.noteStartingMeasurementsSaved"));
      setStep("final");
    },
  });

  const finishMutation = useMutation({
    mutationFn: () => updatePreference({ onboardingStep: MEASUREMENTS_FLOW_DONE_STEP }),
    onSuccess: (preference) => {
      queryClient.setQueryData<User | null>(ME_QUERY_KEY, (current) =>
        current ? { ...current, preference } : current,
      );
      router.replace("/");
    },
  });

  function mutationError(mutation: { error: unknown }) {
    return mutation.error instanceof ApiError ? mutation.error.message : t("onboarding.genericError");
  }

  const hasAnyTapeValue = [...TAPE_TRUNK_FIELDS, ...TAPE_LIMB_FIELDS].some((field) => !!tapeValues[field]);

  if (step === "final") {
    return (
      <View className="flex-1 items-center justify-center gap-6 bg-background px-5">
        <View className="items-center gap-2">
          <AppText variant="headingXl">{t("measurementsFlow.final.title")}</AppText>
          <AppText variant="bodyMd" color="mutedForeground" style={{ textAlign: "center" }}>
            {t("measurementsFlow.final.subtitle")}
          </AppText>
          {finalNote && (
            <AppText variant="caption" color="mutedForeground" style={{ textAlign: "center" }}>
              {finalNote}
            </AppText>
          )}
        </View>
        <Button
          label={finishMutation.isPending ? t("measurementsFlow.final.enteringButton") : t("measurementsFlow.final.goToAppButton")}
          onPress={() => finishMutation.mutate()}
          loading={finishMutation.isPending}
        />
      </View>
    );
  }

  if (step === "m1") {
    return (
      <MeasurementStepShell
        title={t("measurementsFlow.m1.title")}
        subtitle={t("measurementsFlow.m1.subtitle")}
        footer={
          <Button
            label={t("common.continue")}
            onPress={() => {
              if (!mode) return;
              if (mode === "NONE") {
                m1Mutation.mutate();
                return;
              }
              setStep("m2");
            }}
            disabled={!mode || m1Mutation.isPending}
            loading={m1Mutation.isPending}
          />
        }
      >
        {m1Mutation.isError && (
          <AppText variant="bodySm" color="destructive">
            {mutationError(m1Mutation)}
          </AppText>
        )}
        <OptionGroup
          value={mode}
          onChange={setMode}
          options={[
            { value: "TAPE", title: t("measurementsFlow.m1.optionTape") },
            { value: "NONE", title: t("measurementsFlow.m1.optionNone") },
          ] satisfies OptionItem<MeasurementMode>[]}
        />
        <View className="rounded-md bg-card p-3">
          <AppText variant="bodySm" color="mutedForeground">
            {t("measurementsFlow.m1.footerNote")}
          </AppText>
        </View>
      </MeasurementStepShell>
    );
  }

  if (step === "m2") {
    return (
      <MeasurementStepShell
        title={t("measurementsFlow.m2.title")}
        subtitle={t("measurementsFlow.m2.subtitle")}
        footer={
          <>
            {(m2LogNowMutation.isError || m2FinishMutation.isError) && (
              <AppText variant="bodySm" color="destructive">
                {mutationError(m2LogNowMutation.isError ? m2LogNowMutation : m2FinishMutation)}
              </AppText>
            )}
            <Button
              label={t("measurementsFlow.m2.logNowButton")}
              onPress={() => m2LogNowMutation.mutate()}
              disabled={m2LogNowMutation.isPending || m2FinishMutation.isPending}
              loading={m2LogNowMutation.isPending}
            />
            <Button
              label={t("measurementsFlow.m2.finishButton")}
              variant="secondary"
              onPress={() => m2FinishMutation.mutate()}
              disabled={m2LogNowMutation.isPending || m2FinishMutation.isPending}
              loading={m2FinishMutation.isPending}
            />
            <Button label={t("measurementsFlow.m2.backButton")} variant="ghost" onPress={() => setStep("m1")} />
          </>
        }
      >
        <View className="gap-1.5">
          <AppText variant="label" color="mutedForeground">
            {t("measurementsFlow.m2.frequencyLabel")}
          </AppText>
          <Pressable
            onPress={() => setFrequencySheetOpen(true)}
            className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5"
          >
            <AppText variant="bodyMd">{t(`measurementsFlow.m2.frequencyOptions.${frequency}`)}</AppText>
            <ChevronDown size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <View className="rounded-md bg-card p-3">
          <AppText variant="bodySm" color="mutedForeground">
            {t("measurementsFlow.m2.frequencyNote")}
          </AppText>
        </View>

        <View className="gap-2 rounded-md bg-card p-3">
          <View className="gap-0.5">
            <AppText variant="caption" color="mutedForeground">
              {t("measurementsFlow.m2.logNowPrefix")}
            </AppText>
            <AppText variant="bodyMd">{logNowDate ? formatFullDayDate(logNowDate, locale) : "—"}</AppText>
          </View>
          <AppText variant="caption" color="mutedForeground">
            {t("measurementsFlow.m2.finishPrefix")}{" "}
            {finishWithoutLoggingDate ? formatFullDayDate(finishWithoutLoggingDate, locale) : "—"}.
          </AppText>
        </View>

        <OptionListSheet
          open={frequencySheetOpen}
          onOpenChange={setFrequencySheetOpen}
          options={FREQUENCY_OPTIONS.map((option) => ({
            value: option.value,
            label: t(`measurementsFlow.m2.frequencyOptions.${option.value}`),
          }))}
          value={frequency}
          onSelect={setFrequency}
        />
      </MeasurementStepShell>
    );
  }

  return (
    <MeasurementStepShell
      title={t("measurementsFlow.m3.title")}
      subtitle={t("measurementsFlow.m3.subtitle")}
      footer={
        <>
          {m3Mutation.isError && (
            <AppText variant="bodySm" color="destructive">
              {mutationError(m3Mutation)}
            </AppText>
          )}
          <View className="flex-row gap-3">
            <Button label={t("measurementsFlow.m3.backButton")} variant="ghost" onPress={() => setStep("m2")} />
            <Button
              label={t("measurementsFlow.m3.saveButton")}
              className="flex-1"
              onPress={() => m3Mutation.mutate()}
              disabled={!hasAnyTapeValue || m3Mutation.isPending}
              loading={m3Mutation.isPending}
            />
          </View>
        </>
      }
    >
      <Pressable onPress={() => setShowHowTo((value) => !value)} className="flex-row items-center gap-1.5 self-start">
        <Info size={16} color={colors.mutedForeground} />
        <AppText variant="bodySm" color="mutedForeground">
          {t("measurementsFlow.m3.howTo")}
        </AppText>
      </Pressable>
      {showHowTo && (
        <View className="gap-1.5">
          <AppText variant="bodySm" color="mutedForeground">
            • {t("measurementsFlow.m3.howToTip1")}
          </AppText>
          <AppText variant="bodySm" color="mutedForeground">
            • {t("measurementsFlow.m3.howToTip2")}
          </AppText>
          <AppText variant="bodySm" color="mutedForeground">
            • {t("measurementsFlow.m3.howToTip3")}
          </AppText>
        </View>
      )}

      {([
        { label: t("weeklyCheckIn.measurements.trunkLabel"), fields: TAPE_TRUNK_FIELDS },
        { label: t("weeklyCheckIn.measurements.limbLabel"), fields: TAPE_LIMB_FIELDS },
      ] as const).map((group) => (
        <View key={group.label} className="gap-1">
          <AppText variant="caption" color="mutedForeground">
            {group.label.toUpperCase()}
          </AppText>
          {group.fields.map((field) => (
            <View key={field} className="gap-1.5">
              <View className="flex-row items-center gap-1">
                <AppText variant="label" color="mutedForeground">
                  {t(TAPE_FIELD_LABEL_KEY[field])}
                </AppText>
                <InfoTip label={t(TAPE_FIELD_LABEL_KEY[field])}>
                  {t(TAPE_FIELD_HINT_KEY[field])}
                </InfoTip>
              </View>
              <TextField
                keyboardType="decimal-pad"
                value={tapeValues[field] ?? ""}
                onChangeText={(text) => {
                  const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR, 1);
                  if (next !== null) setTapeValues((current) => ({ ...current, [field]: next }));
                }}
              />
            </View>
          ))}
        </View>
      ))}
    </MeasurementStepShell>
  );
}
