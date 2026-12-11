import { useState } from "react";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Info } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { InfoTip } from "@/components/ui/InfoTip";
import { MacroDot } from "@/components/ui/MacroDot";
import { TextField } from "@/components/ui/TextField";
import { OptionGroup, type OptionItem } from "@/components/onboarding/OptionCard";
import { CheckInStepShell } from "@/components/check-in/CheckInStepShell";
import { MeasurementFeedbackCard } from "@/components/check-in/MeasurementFeedbackCard";
import { StepScreenSkeleton } from "@/components/skeletons/StepScreenSkeleton";
import { ApiError } from "@/api/client";
import {
  confirmWeeklyCheckIn,
  previewWeeklyCheckIn,
  type OnboardingMeasurementsPayload,
  type WeeklyCheckInComputed,
} from "@/api/checkIns";
import type { CreateUserGoalPayload } from "@/api/userGoals";
import { ME_QUERY_KEY, useAuth } from "@/auth/AuthContext";
import { useLocale } from "@/i18n";
import type { TranslationKey } from "@/i18n/translate";
import { SelectField } from "@/components/onboarding/SelectField";
import { BODY_FAT_METHOD_OPTIONS } from "@/lib/body-fat-method";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput, sanitizeIntegerInput } from "@/lib/decimal-input";
import { parseDateOnly } from "@/lib/date-utils";
import { formatNumber } from "@/lib/format-number";
import { formatFullDayDate, formatShortDayMonth } from "@/lib/locale";
import { GOAL_OPTIONS } from "@/lib/schemas/goal";
import {
  TAPE_FIELD_HINT_KEY,
  TAPE_FIELD_LABEL_KEY,
  TAPE_LIMB_FIELDS,
  TAPE_TRUNK_FIELDS,
  type TapeField,
} from "@/lib/tape-fields";
import { adjustMacrosForNewCalorieGoal, formatSignedKg } from "@/lib/weekly-check-in";
import { colors } from "@/theme/colors";
import type { BodyFatMethod, CheckIn } from "@/types/checkIn";
import type { Goal } from "@/types/goal";

type Screen = "weight" | "incompleteDays" | "measurements" | "summary" | "expenditure" | "decision" | "reviewPlan" | "final";
type Decision = "MAINTAIN" | "ADJUST" | "CHANGE_PLAN";

function inRange(value: number, min: number, max: number): boolean {
  return Number.isFinite(value) && value >= min && value <= max;
}

function ofCount(a: number, b: number, t: (key: TranslationKey, vars?: Record<string, string | number>) => string): string {
  return t("weeklyCheckIn.summary.ofCount", { a, b });
}

export default function CheckInScreen() {
  const auth = useAuth();
  const user = auth.user;
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();
  const today = new Date();

  const [screen, setScreen] = useState<Screen>("weight");
  const [weightInput, setWeightInput] = useState("");
  const [confirmedWeight, setConfirmedWeight] = useState<number | null>(null);
  const [bodyFatInput, setBodyFatInput] = useState("");
  const [bodyFatMethod, setBodyFatMethod] = useState<BodyFatMethod | null>(null);
  const [bodyFatMethodAttempted, setBodyFatMethodAttempted] = useState(false);
  const [confirmedBodyFatPercent, setConfirmedBodyFatPercent] = useState<number | null>(null);
  const [confirmedBodyFatMethod, setConfirmedBodyFatMethod] = useState<BodyFatMethod | null>(null);
  const [incompleteDates, setIncompleteDates] = useState<Set<string>>(new Set());
  const [preCheckedKey, setPreCheckedKey] = useState<string | null>(null);
  const [tapeValues, setTapeValues] = useState<Partial<Record<TapeField, string>>>({});
  const [confirmedTape, setConfirmedTape] = useState<OnboardingMeasurementsPayload | null>(null);
  const [showHowTo, setShowHowTo] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [reviewGoal, setReviewGoal] = useState<Goal | null>(null);
  const [reviewCalorieGoalInput, setReviewCalorieGoalInput] = useState("");
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [confirmResult, setConfirmResult] = useState<CheckIn | null>(null);

  const contextQuery = useQuery({
    queryKey: ["weekly-check-in-context"],
    queryFn: () => previewWeeklyCheckIn({}),
    enabled: !!user,
  });

  const incompleteDatesArray = Array.from(incompleteDates).sort();
  const previewQuery = useQuery({
    queryKey: [
      "weekly-check-in-preview",
      confirmedWeight,
      confirmedBodyFatPercent,
      confirmedBodyFatMethod,
      incompleteDatesArray.join(","),
      JSON.stringify(confirmedTape),
    ],
    queryFn: () =>
      previewWeeklyCheckIn({
        weight: confirmedWeight ?? undefined,
        bodyFatPercent: confirmedBodyFatPercent ?? undefined,
        bodyFatMethod: confirmedBodyFatMethod ?? undefined,
        incompleteDates: incompleteDatesArray.length ? incompleteDatesArray : undefined,
        measurements: confirmedTape ?? undefined,
      }),
    enabled: confirmedWeight != null,
  });

  const data = previewQuery.data ?? contextQuery.data;

  if (contextQuery.data) {
    const candidateKey = contextQuery.data.candidateDays.map((day) => day.date).join(",");
    if (candidateKey !== preCheckedKey) {
      setPreCheckedKey(candidateKey);
      const preChecked = contextQuery.data.candidateDays.filter((day) => day.autoChecked).map((day) => day.date);
      setIncompleteDates(new Set(preChecked));
    }
  }

  function buildTapePayload(): OnboardingMeasurementsPayload {
    const tapePayload: OnboardingMeasurementsPayload = {};
    for (const field of [...TAPE_TRUNK_FIELDS, ...TAPE_LIMB_FIELDS]) {
      const raw = tapeValues[field];
      if (raw) tapePayload[field] = parseDecimalInput(raw);
    }
    return tapePayload;
  }

  function saveMeasurements() {
    const tapePayload = buildTapePayload();
    setConfirmedTape(Object.keys(tapePayload).length ? tapePayload : null);
    setScreen("summary");
  }

  function skipMeasurements() {
    setConfirmedTape(null);
    setScreen("summary");
  }

  function toggleIncomplete(date: string) {
    setIncompleteDates((current) => {
      const next = new Set(current);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  }

  const confirmMutation = useMutation({
    mutationFn: async (vars: { finalDecision: Decision; newGoal?: CreateUserGoalPayload }) => {
      if (confirmedWeight == null) throw new Error("weight required");
      const tapePayload = buildTapePayload();
      return confirmWeeklyCheckIn({
        weight: confirmedWeight,
        bodyFatPercent: confirmedBodyFatPercent ?? undefined,
        bodyFatMethod: confirmedBodyFatMethod ?? undefined,
        incompleteDates: incompleteDatesArray.length ? incompleteDatesArray : undefined,
        measurements: Object.keys(tapePayload).length ? tapePayload : undefined,
        decision: vars.finalDecision,
        newGoal: vars.newGoal,
      });
    },
    onSuccess: (result, vars) => {
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["latest-check-in"] });
      void queryClient.invalidateQueries({ queryKey: ["weekly-check-in"] });
      void queryClient.invalidateQueries({ queryKey: ["active-goal"] });
      void queryClient.invalidateQueries({ queryKey: ["weekly-balance"] });
      void queryClient.invalidateQueries({ queryKey: ["check-ins"] });
      void queryClient.invalidateQueries({ queryKey: ["user-goals"] });
      setDecision(vars.finalDecision);
      setConfirmResult(result);
      setScreen("final");
    },
  });

  function mutationError(mutation: { error: unknown }) {
    return mutation.error instanceof ApiError ? mutation.error.message : t("onboarding.genericError");
  }

  const parsedWeight = parseDecimalInput(weightInput);
  const weightOutOfRange = weightInput !== "" && !inRange(parsedWeight, 30, 300);
  const parsedBodyFat = parseDecimalInput(bodyFatInput);
  const bodyFatOutOfRange = bodyFatInput !== "" && !inRange(parsedBodyFat, 3, 70);
  const bodyFatMethodMissing = bodyFatInput !== "" && !bodyFatOutOfRange && !bodyFatMethod;

  function handleWeightContinue() {
    if (weightInput === "" || weightOutOfRange || bodyFatOutOfRange) return;
    if (bodyFatMethodMissing) {
      setBodyFatMethodAttempted(true);
      return;
    }
    setConfirmedWeight(parsedWeight);
    setConfirmedBodyFatPercent(bodyFatInput !== "" ? parsedBodyFat : null);
    setConfirmedBodyFatMethod(bodyFatInput !== "" ? bodyFatMethod : null);
    const candidates = contextQuery.data?.candidateDays ?? [];
    if (candidates.length > 0) {
      setScreen("incompleteDays");
    } else {
      setScreen(contextQuery.data?.measurementsDue ? "measurements" : "summary");
    }
  }

  const close = () => router.replace("/");

  const stepsOrder: Screen[] = [
    "weight",
    ...(contextQuery.data && contextQuery.data.candidateDays.length > 0 ? (["incompleteDays"] as Screen[]) : []),
    ...(data?.measurementsDue ? (["measurements"] as Screen[]) : []),
    "summary",
    "expenditure",
    "decision",
  ];
  const stepIndex = Math.max(0, stepsOrder.indexOf(screen === "reviewPlan" ? "decision" : screen));
  const totalSteps = stepsOrder.length;

  function goBackFrom(current: Screen) {
    const index = stepsOrder.indexOf(current);
    if (index <= 0) {
      setCancelDialogOpen(true);
      return;
    }
    setScreen(stepsOrder[index - 1]);
  }

  const headerLabel = t("weeklyCheckIn.headerLabel", { day: formatShortDayMonth(today, locale) });

  const cancelDialog = (
    <ConfirmDialog
      open={cancelDialogOpen}
      onOpenChange={setCancelDialogOpen}
      title={t("weeklyCheckIn.cancelTitle")}
      description={t("weeklyCheckIn.cancelPrompt")}
      confirmLabel={t("common.close")}
      onConfirm={close}
    />
  );

  if (!user || contextQuery.isLoading || !data) {
    return <StepScreenSkeleton />;
  }

  if (screen === "weight") {
    return (
      <>
        <CheckInStepShell
          headerLabel={headerLabel}
          stepIndex={stepIndex}
          totalSteps={totalSteps}
          leading="close"
          onLeadingAction={() => setCancelDialogOpen(true)}
          title={t("weeklyCheckIn.weight.title")}
          subtitle={t("weeklyCheckIn.weight.subtitle")}
          footer={
            <Button
              label={t("common.continue")}
              onPress={handleWeightContinue}
              disabled={weightInput === "" || weightOutOfRange || bodyFatOutOfRange}
            />
          }
        >
          <TextField
            placeholder="kg"
            keyboardType="decimal-pad"
            value={weightInput}
            onChangeText={(text) => {
              const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR);
              if (next !== null) setWeightInput(next);
            }}
            invalid={weightOutOfRange}
          />
          {weightOutOfRange && (
            <AppText variant="bodySm" color="destructive">
              {t("weeklyCheckIn.weight.outOfRange")}
            </AppText>
          )}
          <TextField
            label={t("weeklyCheckIn.weight.bodyFatLabel")}
            placeholder="%"
            keyboardType="decimal-pad"
            value={bodyFatInput}
            onChangeText={(text) => {
              const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR);
              if (next !== null) setBodyFatInput(next);
            }}
            invalid={bodyFatOutOfRange}
          />
          {bodyFatOutOfRange && (
            <AppText variant="bodySm" color="destructive">
              {t("weeklyCheckIn.weight.bodyFatOutOfRange")}
            </AppText>
          )}
          {bodyFatInput !== "" && !bodyFatOutOfRange && (
            <SelectField
              label={t("weeklyCheckIn.weight.bodyFatMethodLabel")}
              value={bodyFatMethod}
              placeholder={t("common.selectPlaceholder")}
              options={BODY_FAT_METHOD_OPTIONS.map((option) => ({
                value: option.value,
                label: t(`onboarding.bodyFat.methodOptions.${option.value}`),
              }))}
              onSelect={(value) => {
                setBodyFatMethod(value);
                setBodyFatMethodAttempted(false);
              }}
              fallbackValue="OTHER"
              error={bodyFatMethodMissing && bodyFatMethodAttempted ? t("weeklyCheckIn.weight.bodyFatMethodMissing") : undefined}
            />
          )}
          {data.lastCheckIn && (
            <AppText variant="bodySm" color="mutedForeground" style={{ textAlign: "center" }}>
              {weightInput && !weightOutOfRange
                ? t(data.isFirstCheckIn ? "weeklyCheckIn.weight.sinceStart" : "weeklyCheckIn.weight.sinceLast", {
                    value: formatSignedKg(parsedWeight - data.lastCheckIn.weightKg),
                  })
                : " "}
            </AppText>
          )}
          {data.lastCheckIn && (
            <View className="flex-row items-center justify-between rounded-md bg-card p-3">
              <AppText variant="bodySm" color="mutedForeground">
                {t(data.lastCheckIn.onboarding ? "weeklyCheckIn.weight.startLabel" : "weeklyCheckIn.weight.previousLabel", {
                  day: formatFullDayDate(parseDateOnly(data.lastCheckIn.date), locale),
                })}
              </AppText>
              <AppText variant="numberMd">
                {data.lastCheckIn.weightKg.toFixed(2).replace(".", DECIMAL_SEPARATOR)} kg
              </AppText>
            </View>
          )}
        </CheckInStepShell>
        {cancelDialog}
      </>
    );
  }

  if (screen === "incompleteDays") {
    const candidates = contextQuery.data?.candidateDays ?? [];
    return (
      <CheckInStepShell
        headerLabel={headerLabel}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        leading="back"
        onLeadingAction={() => goBackFrom("incompleteDays")}
        title={t("weeklyCheckIn.incompleteDays.title")}
        subtitle={t("weeklyCheckIn.incompleteDays.subtitle")}
        footer={
          <Button
            label={t("common.continue")}
            onPress={() => setScreen(contextQuery.data?.measurementsDue ? "measurements" : "summary")}
          />
        }
      >
        <View className="rounded-md bg-card">
          {candidates.map((day, index) => {
            const checked = incompleteDates.has(day.date);
            return (
              <Pressable
                key={day.date}
                onPress={() => toggleIncomplete(day.date)}
                className="flex-row items-center justify-between gap-3 p-3"
                style={index > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
              >
                <View className="gap-0.5">
                  <AppText variant="bodyMd">{formatFullDayDate(parseDateOnly(day.date), locale)}</AppText>
                  <AppText variant="caption" color="mutedForeground">
                    {day.consumedKcal === 0
                      ? t("weeklyCheckIn.incompleteDays.noLogs")
                      : t("weeklyCheckIn.incompleteDays.kcalOfGoal", {
                          consumed: formatNumber(day.consumedKcal),
                          goal: formatNumber(day.goalKcal),
                        })}
                  </AppText>
                </View>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 4,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: checked ? colors.primary : "transparent",
                    borderWidth: checked ? 0 : 1,
                    borderColor: colors.border,
                  }}
                >
                  {checked && (
                    <AppText variant="caption" color="primaryForeground">
                      ✓
                    </AppText>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
        <AppText variant="caption" color="mutedForeground">
          {t("weeklyCheckIn.incompleteDays.note")}
        </AppText>
      </CheckInStepShell>
    );
  }

  if (screen === "measurements") {
    return (
      <CheckInStepShell
        headerLabel={headerLabel}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        leading="back"
        onLeadingAction={() => goBackFrom("measurements")}
        title={t("weeklyCheckIn.measurements.title")}
        subtitle={
          data.lastMeasurementsDate
            ? t("weeklyCheckIn.measurements.subtitlePrefilled", {
                day: formatFullDayDate(parseDateOnly(data.lastMeasurementsDate), locale),
              })
            : t("weeklyCheckIn.measurements.subtitleEmpty")
        }
        footer={
          <View className="flex-row gap-3">
            <Button label={t("weeklyCheckIn.measurements.skip")} variant="ghost" onPress={skipMeasurements} />
            <Button label={t("common.save")} className="flex-1" onPress={saveMeasurements} />
          </View>
        }
      >
        <Pressable onPress={() => setShowHowTo((value) => !value)} className="flex-row items-center gap-1.5 self-start">
          <Info size={16} color={colors.mutedForeground} />
          <AppText variant="bodySm" color="mutedForeground">
            {t("weeklyCheckIn.measurements.howTo")}
          </AppText>
        </Pressable>
        {showHowTo && (
          <View className="gap-1.5">
            <AppText variant="bodySm" color="mutedForeground">
              • {t("weeklyCheckIn.measurements.howToTip1")}
            </AppText>
            <AppText variant="bodySm" color="mutedForeground">
              • {t("weeklyCheckIn.measurements.howToTip2")}
            </AppText>
            <AppText variant="bodySm" color="mutedForeground">
              • {t("weeklyCheckIn.measurements.howToTip3")}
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
                  value={tapeValues[field] ?? (data.lastMeasurements?.[field] != null ? String(data.lastMeasurements[field]) : "")}
                  onChangeText={(text) => {
                    const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR, 1);
                    if (next !== null) setTapeValues((current) => ({ ...current, [field]: next }));
                  }}
                />
              </View>
            ))}
          </View>
        ))}
      </CheckInStepShell>
    );
  }

  if (screen === "summary" && data.computed) {
    const computed = data.computed;
    const isFirst = computed.isFirstCheckIn;
    const pacePct =
      !isFirst && computed.plannedWeeklyRateKg != null
        ? Math.min(100, Math.max(0, (Math.abs(computed.paceKgPerWeek) / Math.max(Math.abs(computed.plannedWeeklyRateKg), 0.01)) * 100))
        : 0;
    return (
      <CheckInStepShell
        headerLabel={headerLabel}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        leading="back"
        onLeadingAction={() => goBackFrom("summary")}
        title={t("weeklyCheckIn.summary.title")}
        subtitle={`${formatFullDayDate(parseDateOnly(data.periodStart), locale)} – ${formatFullDayDate(parseDateOnly(data.periodEnd), locale)}`}
        footer={<Button label={t("common.continue")} onPress={() => setScreen("expenditure")} />}
      >
        <View className="gap-3 rounded-md bg-card p-3">
          <AppText variant="caption" color="mutedForeground">
            {t(isFirst ? "weeklyCheckIn.summary.changeSinceStartLabel" : "weeklyCheckIn.summary.actualPaceLabel")}
          </AppText>
          <View className="flex-row items-baseline gap-1">
            <AppText variant="numberXl">{formatSignedKg(isFirst ? computed.firstCheckInDiffKg ?? 0 : computed.paceKgPerWeek)}</AppText>
            {!isFirst && (
              <AppText variant="caption" color="mutedForeground">
                {t("weeklyCheckIn.summary.weeklyUnit")}
              </AppText>
            )}
          </View>
          {!isFirst && computed.plannedWeeklyRateKg != null && (
            <>
              <View className="h-2 rounded-full bg-muted">
                <View className="h-full rounded-full bg-foreground" style={{ width: `${pacePct}%` }} />
              </View>
              <View className="flex-row items-center justify-between">
                <AppText variant="caption" color="mutedForeground">
                  0
                </AppText>
                <AppText variant="caption" color="mutedForeground">
                  {t("weeklyCheckIn.summary.planLabel", {
                    value: `${formatSignedKg(computed.plannedWeeklyRateKg)} ${t("weeklyCheckIn.summary.weeklyUnit")}`,
                  })}
                </AppText>
              </View>
            </>
          )}
        </View>

        <View className="rounded-md bg-card">
          <SummaryRow
            label={t("weeklyCheckIn.summary.avgIntakeLabel")}
            value={`${formatNumber(Math.round(computed.avgIntakeKcal))} / ${data.activeGoal ? formatNumber(data.activeGoal.calorieGoal) : "—"} kcal`}
          />
          <SummaryRow label={t("weeklyCheckIn.summary.daysConsideredLabel")} value={ofCount(computed.daysConsidered, 7, t)} divider />
          <SummaryRow
            label={t("weeklyCheckIn.summary.workoutsLabel")}
            value={ofCount(computed.workoutsCompleted, computed.workoutsPlanned, t)}
            divider
          />
          {computed.avgStepsPerDay != null && (
            <SummaryRow
              label={t("weeklyCheckIn.summary.avgStepsLabel")}
              value={`${formatNumber(computed.avgStepsPerDay)} / ${user.preference?.dailyStepsGoal ?? "—"}`}
              divider
            />
          )}
          {computed.avgWaterMlPerDay != null && (
            <SummaryRow
              label={t("weeklyCheckIn.summary.avgWaterLabel")}
              value={`${formatNumber(Math.round((computed.avgWaterMlPerDay / 1000) * 10) / 10)} L`}
              divider
            />
          )}
        </View>

        {computed.measurementFeedback && <MeasurementFeedbackCard feedback={computed.measurementFeedback} />}
      </CheckInStepShell>
    );
  }

  if (screen === "expenditure" && data.computed) {
    const computed = data.computed;
    const changed = computed.calibrated && computed.getPreviousKcal !== computed.getUpdatedKcal;
    return (
      <CheckInStepShell
        headerLabel={headerLabel}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        leading="back"
        onLeadingAction={() => goBackFrom("expenditure")}
        title={t("weeklyCheckIn.expenditure.title")}
        subtitle={t("weeklyCheckIn.expenditure.subtitle")}
        footer={<Button label={t("common.continue")} onPress={() => setScreen("decision")} />}
      >
        <View className="gap-2 rounded-md bg-card p-3">
          <AppText variant="caption" color="mutedForeground">
            {t("weeklyCheckIn.expenditure.label")}
          </AppText>
          {changed ? (
            <View className="flex-row items-baseline gap-2">
              <AppText variant="numberMd" color="mutedForeground" style={{ textDecorationLine: "line-through" }}>
                {formatNumber(Math.round(computed.getPreviousKcal))}
              </AppText>
              <AppText variant="bodyMd" color="mutedForeground">
                →
              </AppText>
              <AppText variant="numberXl">{formatNumber(Math.round(computed.getUpdatedKcal))}</AppText>
              <AppText variant="caption" color="mutedForeground">
                {t("weeklyCheckIn.expenditure.unit")}
              </AppText>
            </View>
          ) : (
            <View className="flex-row items-baseline gap-2">
              <AppText variant="numberXl">{formatNumber(Math.round(computed.getUpdatedKcal))}</AppText>
              <AppText variant="caption" color="mutedForeground">
                {t("weeklyCheckIn.expenditure.unit")}
              </AppText>
            </View>
          )}
          {changed ? (
            <AppText variant="caption" color="mutedForeground">
              {t("weeklyCheckIn.expenditure.vsLastWeek", {
                value: formatSignedKg(Math.round(computed.getUpdatedKcal - computed.getPreviousKcal)).replace(",00", ""),
              })}
            </AppText>
          ) : (
            <AppText variant="caption" color="mutedForeground">
              {t(computed.isFirstCheckIn ? "weeklyCheckIn.expenditure.firstCheckInNote" : "weeklyCheckIn.expenditure.fewDaysNote", {
                count: computed.daysConsidered,
              })}
            </AppText>
          )}
        </View>
        <AppText variant="caption" color="mutedForeground">
          {t("weeklyCheckIn.expenditure.workoutsStepsNote")}
        </AppText>
      </CheckInStepShell>
    );
  }

  if (screen === "decision" && data.computed && data.activeGoal) {
    const computed: WeeklyCheckInComputed = data.computed;
    const activeGoal = data.activeGoal;
    const scenario = computed.scenario ?? "no_calibration";
    const recalculated = computed.calorieGoalRecalculated ?? activeGoal.calorieGoal;
    const diff = recalculated - activeGoal.calorieGoal;

    let subtitleKey: TranslationKey;
    if (scenario === "persistent_difference") {
      subtitleKey = diff > 0 ? "weeklyCheckIn.decision.subtitlePersistentOver" : "weeklyCheckIn.decision.subtitlePersistentUnder";
    } else if (scenario === "small_difference") {
      subtitleKey = Math.abs(diff) > 100 ? "weeklyCheckIn.decision.subtitleSmallFirstTime" : "weeklyCheckIn.decision.subtitleSmallNormal";
    } else {
      subtitleKey = computed.isFirstCheckIn
        ? "weeklyCheckIn.decision.subtitleNoCalibrationFirst"
        : "weeklyCheckIn.decision.subtitleNoCalibrationFewDays";
    }

    const showAdjust = scenario !== "no_calibration";
    const suggested: "ADJUST" | "MAINTAIN" = scenario === "persistent_difference" ? "ADJUST" : "MAINTAIN";
    const selected = decision ?? suggested;

    const adjustedMacros = adjustMacrosForNewCalorieGoal(
      { calorieGoal: activeGoal.calorieGoal, proteinGoal: activeGoal.proteinGoal, carbGoal: activeGoal.carbGoal, fatGoal: activeGoal.fatGoal },
      recalculated,
    );

    function handlePrimary() {
      if (selected === "CHANGE_PLAN") {
        setReviewGoal(activeGoal.goal);
        setReviewCalorieGoalInput(String(activeGoal.calorieGoal));
        setScreen("reviewPlan");
        return;
      }
      if (selected === "ADJUST") {
        confirmMutation.mutate({
          finalDecision: "ADJUST",
          newGoal: {
            goal: activeGoal.goal,
            calorieGoal: adjustedMacros.calorieGoal,
            proteinGoal: adjustedMacros.proteinGoal,
            carbGoal: adjustedMacros.carbGoal,
            fatGoal: adjustedMacros.fatGoal,
          },
        });
        return;
      }
      confirmMutation.mutate({ finalDecision: "MAINTAIN" });
    }

    return (
      <CheckInStepShell
        headerLabel={headerLabel}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        leading="back"
        onLeadingAction={() => goBackFrom("decision")}
        title={t("weeklyCheckIn.decision.title")}
        subtitle={t(subtitleKey)}
        footer={
          <>
            {confirmMutation.isError && (
              <AppText variant="bodySm" color="destructive">
                {mutationError(confirmMutation)}
              </AppText>
            )}
            <Button
              label={selected === "CHANGE_PLAN" ? t("weeklyCheckIn.decision.reviewPlan") : t("weeklyCheckIn.decision.confirm")}
              onPress={handlePrimary}
              disabled={confirmMutation.isPending}
              loading={confirmMutation.isPending}
            />
          </>
        }
      >
        <View className="gap-3">
          {showAdjust && (
            <DecisionOption
              title={t("weeklyCheckIn.decision.adjustOption", { value: formatNumber(recalculated) })}
              description={t(
                scenario === "persistent_difference"
                  ? "weeklyCheckIn.decision.adjustDescriptionPersistent"
                  : "weeklyCheckIn.decision.adjustDescriptionSmall",
                { rate: formatSignedKg(computed.expectedWeeklyRateKgIfMaintain ?? 0), value: formatNumber(Math.abs(diff)) },
              )}
              suggested={suggested === "ADJUST"}
              selected={selected === "ADJUST"}
              onSelect={() => setDecision("ADJUST")}
            />
          )}
          <DecisionOption
            title={t("weeklyCheckIn.decision.maintainOption", { value: formatNumber(activeGoal.calorieGoal) })}
            description={t(
              scenario === "persistent_difference"
                ? "weeklyCheckIn.decision.maintainDescriptionPersistent"
                : scenario === "small_difference"
                  ? "weeklyCheckIn.decision.maintainDescriptionSmall"
                  : "weeklyCheckIn.decision.maintainDescriptionNoCalibration",
              { rate: formatSignedKg(computed.expectedWeeklyRateKgIfMaintain ?? 0) },
            )}
            suggested={suggested === "MAINTAIN"}
            selected={selected === "MAINTAIN"}
            onSelect={() => setDecision("MAINTAIN")}
          />
          <DecisionOption
            title={t("weeklyCheckIn.decision.changePlanTitle")}
            description={t("weeklyCheckIn.decision.changePlanDescription")}
            suggested={false}
            selected={selected === "CHANGE_PLAN"}
            onSelect={() => setDecision("CHANGE_PLAN")}
          />
        </View>
        <AppText variant="caption" color="mutedForeground">
          {t("weeklyCheckIn.decision.footerNote")}
        </AppText>
      </CheckInStepShell>
    );
  }

  if (screen === "reviewPlan" && data.activeGoal) {
    const activeGoal = data.activeGoal;
    const parsedCalorieGoal = parseDecimalInput(reviewCalorieGoalInput);
    const preview = adjustMacrosForNewCalorieGoal(
      { calorieGoal: activeGoal.calorieGoal, proteinGoal: activeGoal.proteinGoal, carbGoal: activeGoal.carbGoal, fatGoal: activeGoal.fatGoal },
      parsedCalorieGoal || activeGoal.calorieGoal,
    );
    return (
      <CheckInStepShell
        headerLabel={headerLabel}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        leading="back"
        onLeadingAction={() => setScreen("decision")}
        title={t("weeklyCheckIn.decision.changePlanTitle")}
        subtitle={t("weeklyCheckIn.decision.changePlanDescription")}
        footer={
          <>
            {confirmMutation.isError && (
              <AppText variant="bodySm" color="destructive">
                {mutationError(confirmMutation)}
              </AppText>
            )}
            <Button
              label={t("weeklyCheckIn.decision.confirm")}
              disabled={!reviewGoal || !parsedCalorieGoal || confirmMutation.isPending}
              loading={confirmMutation.isPending}
              onPress={() => {
                if (!reviewGoal || !parsedCalorieGoal) return;
                confirmMutation.mutate({
                  finalDecision: "CHANGE_PLAN",
                  newGoal: { goal: reviewGoal, calorieGoal: preview.calorieGoal, proteinGoal: preview.proteinGoal, carbGoal: preview.carbGoal, fatGoal: preview.fatGoal },
                });
              }}
            />
          </>
        }
      >
        <OptionGroup
          value={reviewGoal}
          onChange={setReviewGoal}
          options={GOAL_OPTIONS.map<OptionItem<Goal>>((option) => ({
            value: option.value,
            title: t(`dashboard.goal.types.${option.value}`),
            description: t(`onboarding.objective.goalDescriptions.${option.value}`),
          }))}
        />
        <TextField
          label={t("weeklyCheckIn.decision.dailyGoalLabel")}
          keyboardType="number-pad"
          value={reviewCalorieGoalInput}
          onChangeText={(text) => {
            const next = sanitizeIntegerInput(text);
            if (next !== null) setReviewCalorieGoalInput(next);
          }}
        />
        <View className="flex-row items-center gap-4 rounded-md bg-card p-3">
          <View className="flex-row items-center gap-1.5">
            <MacroDot macro="protein" />
            <AppText variant="caption" color="mutedForeground">
              {formatNumber(preview.proteinGoal)} g
            </AppText>
          </View>
          <View className="flex-row items-center gap-1.5">
            <MacroDot macro="carbs" />
            <AppText variant="caption" color="mutedForeground">
              {formatNumber(preview.carbGoal)} g
            </AppText>
          </View>
          <View className="flex-row items-center gap-1.5">
            <MacroDot macro="fat" />
            <AppText variant="caption" color="mutedForeground">
              {formatNumber(preview.fatGoal)} g
            </AppText>
          </View>
        </View>
      </CheckInStepShell>
    );
  }

  return (
    <View className="flex-1 items-center justify-center gap-6 bg-background px-5">
      <View className="items-center gap-2">
        <AppText variant="headingXl">{t("weeklyCheckIn.final.title")}</AppText>
        <AppText variant="bodyMd" color="mutedForeground" style={{ textAlign: "center" }}>
          {t(
            decision === "MAINTAIN"
              ? "weeklyCheckIn.final.subtitleMaintained"
              : decision === "ADJUST"
                ? "weeklyCheckIn.final.subtitleAdjusted"
                : "weeklyCheckIn.final.subtitleChanged",
          )}
        </AppText>
      </View>
      {confirmResult?.calorieGoalAfter != null && (
        <View className="w-full gap-2 rounded-md bg-card p-3">
          <AppText variant="caption" color="mutedForeground">
            {t("weeklyCheckIn.final.dailyTargetLabel")}
          </AppText>
          <AppText variant="numberXl">{formatNumber(confirmResult.calorieGoalAfter)} kcal</AppText>
          <View className="flex-row items-center gap-4">
            <View className="flex-row items-center gap-1.5">
              <MacroDot macro="protein" />
              <AppText variant="caption" color="mutedForeground">
                {formatNumber(confirmResult.proteinGoalAfter ?? 0)} g
              </AppText>
            </View>
            <View className="flex-row items-center gap-1.5">
              <MacroDot macro="carbs" />
              <AppText variant="caption" color="mutedForeground">
                {formatNumber(confirmResult.carbGoalAfter ?? 0)} g
              </AppText>
            </View>
            <View className="flex-row items-center gap-1.5">
              <MacroDot macro="fat" />
              <AppText variant="caption" color="mutedForeground">
                {formatNumber(confirmResult.fatGoalAfter ?? 0)} g
              </AppText>
            </View>
          </View>
        </View>
      )}
      <Button label={t("weeklyCheckIn.final.goHome")} onPress={close} />
    </View>
  );
}

function SummaryRow({ label, value, divider }: { label: string; value: string; divider?: boolean }) {
  return (
    <View className="flex-row items-center justify-between p-3" style={divider ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}>
      <AppText variant="bodyMd">{label}</AppText>
      <AppText variant="numberMd">{value}</AppText>
    </View>
  );
}

function DecisionOption({
  title,
  description,
  suggested,
  selected,
  onSelect,
}: {
  title: string;
  description: string;
  suggested: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const { t } = useLocale();
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className="gap-1 rounded-md bg-card px-4 py-3"
      style={{ borderWidth: 1.5, borderColor: selected ? colors.primary : "transparent" }}
    >
      <View className="flex-row items-center gap-2">
        <AppText variant="headingMd">{title}</AppText>
        {suggested && (
          <View className="rounded-full bg-muted px-2 py-0.5">
            <AppText variant="caption">{t("weeklyCheckIn.decision.suggestedTag")}</AppText>
          </View>
        )}
      </View>
      <AppText variant="caption" color="mutedForeground">
        {description}
      </AppText>
    </Pressable>
  );
}
