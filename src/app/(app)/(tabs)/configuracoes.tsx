import { useRef, useState, type ComponentRef } from "react";
import { ChevronDown, LogOut } from "lucide-react-native";
import { Pressable, ScrollView, Switch, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/auth/AuthContext";
import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { OptionListSheet } from "@/components/ui/OptionListSheet";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/api/client";
import { deleteAccount, updatePreference } from "@/api/users";
import { useLocale } from "@/i18n";
import { DECIMAL_SEPARATOR, parseDecimalInput, sanitizeDecimalInput, sanitizeIntegerInput } from "@/lib/decimal-input";
import { calculateWaterGoalMl, formatLiters, WHO_WATER_ML_PER_KG_MAX, WHO_WATER_ML_PER_KG_MIN } from "@/lib/hydration";
import { DAY_OF_WEEK_OPTIONS as WEEKDAY_OPTIONS } from "@/lib/workout-constants";
import { colors } from "@/theme/colors";
import { fontFamily, textStyles } from "@/theme/typography";
import type { Locale } from "@/types/locale";
import type { BodyFatFormula, MeasurementFrequency, MeasurementSystem, Weekday } from "@/types/user";

const MEASUREMENT_FREQUENCY_OPTIONS: { value: MeasurementFrequency }[] = [
  { value: "EVERY_CHECKIN" },
  { value: "EVERY_15_DAYS" },
  { value: "MONTHLY" },
  { value: "NEVER" },
];

const DELETE_REASON_CODES = [
  "notUsing",
  "missingFeatures",
  "foundAlternative",
  "tooComplicated",
  "privacyConcerns",
  "other",
  "preferNotToSay",
] as const;

/** Ported from fitmate-frontend's (protected)/settings/page.tsx. The theme
 * switcher card is skipped — the web itself hides it while
 * LIGHT_THEME_READY is false, and the mobile app is dark-only for now. */
export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [checkInWeekday, setCheckInWeekday] = useState<Weekday | "">(() => user?.preference?.checkInWeekday ?? "");
  const [measurementFrequency, setMeasurementFrequency] = useState<MeasurementFrequency | "">(
    () => user?.preference?.measurementFrequency ?? "",
  );
  const [waterMlPerKg, setWaterMlPerKg] = useState(() => String(user?.preference?.waterMlPerKg ?? WHO_WATER_ML_PER_KG_MIN));
  const [weeklyFeedback, setWeeklyFeedback] = useState(() => user?.preference?.weeklyFeedbackEnabled ?? true);
  const [measurementSystem, setMeasurementSystem] = useState<MeasurementSystem>(
    () => user?.preference?.measurementSystem ?? "METRIC",
  );
  const [stepsGoal, setStepsGoal] = useState(() => String(user?.preference?.dailyStepsGoal ?? 10000));
  const [includeSteps, setIncludeSteps] = useState(() => user?.preference?.includeStepsInExpenditure ?? true);
  const [bodyFatFormula, setBodyFatFormula] = useState<BodyFatFormula>(() => user?.preference?.bodyFatFormula ?? "MANUAL");

  const [languageSheetOpen, setLanguageSheetOpen] = useState(false);
  const [weekdaySheetOpen, setWeekdaySheetOpen] = useState(false);
  const [frequencySheetOpen, setFrequencySheetOpen] = useState(false);
  const [measurementSystemSheetOpen, setMeasurementSystemSheetOpen] = useState(false);
  const [bodyFatSheetOpen, setBodyFatSheetOpen] = useState(false);

  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [confirmSheetOpen, setConfirmSheetOpen] = useState(false);
  const [deletionReason, setDeletionReason] = useState("");
  const [deletionReasonDetail, setDeletionReasonDetail] = useState("");
  const [password, setPassword] = useState("");
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const languageMutation = useMutation({ mutationFn: updatePreference, onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }) });
  const preferenceMutation = useMutation({ mutationFn: updatePreference, onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }) });
  const waterPreferenceMutation = useMutation({ mutationFn: updatePreference, onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }) });
  const weeklyFeedbackMutation = useMutation({ mutationFn: updatePreference, onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }) });
  const measurementSystemMutation = useMutation({ mutationFn: updatePreference, onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }) });
  const stepsGoalMutation = useMutation({ mutationFn: updatePreference, onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }) });
  const bodyFatFormulaMutation = useMutation({ mutationFn: updatePreference, onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }) });
  const expenditurePreferenceMutation = useMutation({
    mutationFn: updatePreference,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["me"] });
      void queryClient.invalidateQueries({ queryKey: ["daily-expenditure"] });
    },
  });

  const deletionMutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => void logout(),
  });

  if (!user) return null;

  const watchedWaterMlPerKg = parseDecimalInput(waterMlPerKg) || 0;
  const waterGoalMl = watchedWaterMlPerKg > 0 ? calculateWaterGoalMl(user.weight, watchedWaterMlPerKg) : 0;
  const isWaterValueValid = watchedWaterMlPerKg >= 20 && watchedWaterMlPerKg <= 60;

  const stepsGoalNumber = Number(stepsGoal);
  const isStepsGoalValid = Number.isInteger(stepsGoalNumber) && stepsGoalNumber >= 0 && stepsGoalNumber <= 100000;

  const saved = user.preference;
  const checkInChanged =
    checkInWeekday !== (saved?.checkInWeekday ?? "") || measurementFrequency !== (saved?.measurementFrequency ?? "");
  const waterChanged = watchedWaterMlPerKg !== (saved?.waterMlPerKg ?? WHO_WATER_ML_PER_KG_MIN);
  const stepsGoalChanged = stepsGoalNumber !== (saved?.dailyStepsGoal ?? 10000);
  const includeStepsChanged = includeSteps !== (saved?.includeStepsInExpenditure ?? true);
  const bodyFatFormulaChanged = bodyFatFormula !== (saved?.bodyFatFormula ?? "MANUAL");

  function handleSavePreferences() {
    if (!checkInWeekday || !measurementFrequency || !checkInChanged) return;
    preferenceMutation.mutate({ checkInWeekday, measurementFrequency });
  }

  function handleSaveWaterPreference() {
    if (!isWaterValueValid || !waterChanged) return;
    waterPreferenceMutation.mutate({ waterMlPerKg: watchedWaterMlPerKg });
  }

  function handleSaveStepsGoal() {
    if (!isStepsGoalValid || !stepsGoalChanged) return;
    stepsGoalMutation.mutate({ dailyStepsGoal: stepsGoalNumber });
  }

  function handleSaveBodyFatFormula() {
    if (!bodyFatFormulaChanged) return;
    bodyFatFormulaMutation.mutate({ bodyFatFormula });
  }

  function handleSaveExpenditurePreference() {
    if (!includeStepsChanged) return;
    expenditurePreferenceMutation.mutate({ includeStepsInExpenditure: includeSteps });
  }

  function handleLanguageChange(next: Locale) {
    if (next === locale && next === saved?.language) return;
    setLocale(next);
    if (next !== saved?.language) languageMutation.mutate({ language: next });
  }

  function dismissDeleteSheet() {
    setDeleteSheetOpen(false);
    setDeletionReason("");
    setDeletionReasonDetail("");
  }

  function dismissConfirmSheet() {
    setConfirmSheetOpen(false);
    setPassword("");
    deletionMutation.reset();
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 pb-10">
        <View style={{ height: insets.top + 8 }} />
        <AppText variant="headingXl">{t("settings.title")}</AppText>

        <Card className="gap-3">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.language.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.language.description")}
            </AppText>
          </View>
          <Pressable
            onPress={() => setLanguageSheetOpen(true)}
            className="flex-row items-center justify-between self-start rounded-md border border-input px-3 py-2"
          >
            <AppText variant="bodySm">{t(`languageSwitcher.${locale.toLowerCase() as "pt" | "en"}`)}</AppText>
            <ChevronDown size={14} color={colors.mutedForeground} style={{ marginLeft: 8 }} />
          </Pressable>
        </Card>

        <Card className="gap-4">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.checkin.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.checkin.description")}
            </AppText>
          </View>

          <View className="gap-1.5">
            <AppText variant="label">{t("settings.checkin.weekdayLabel")}</AppText>
            <Pressable onPress={() => setWeekdaySheetOpen(true)} className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5">
              <AppText variant="bodyMd">{checkInWeekday ? t(`dayOfWeek.${checkInWeekday}`) : t("common.selectPlaceholder")}</AppText>
              <ChevronDown size={16} color={colors.mutedForeground} />
            </Pressable>
          </View>

          <View className="gap-1.5">
            <AppText variant="label">{t("settings.checkin.frequencyLabel")}</AppText>
            <Pressable onPress={() => setFrequencySheetOpen(true)} className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5">
              <AppText variant="bodyMd">
                {measurementFrequency ? t(`measurementFrequency.${measurementFrequency}.label`) : t("common.selectPlaceholder")}
              </AppText>
              <ChevronDown size={16} color={colors.mutedForeground} />
            </Pressable>
          </View>

          {preferenceMutation.error && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {preferenceMutation.error instanceof ApiError ? preferenceMutation.error.message : t("settings.checkin.error")}
            </AppText>
          )}
          {preferenceMutation.isSuccess && (
            <AppText variant="bodySm" color="primary">
              {t("settings.checkin.success")}
            </AppText>
          )}

          <Button
            label={preferenceMutation.isPending ? t("common.saving") : t("common.save")}
            className="self-start"
            disabled={!checkInWeekday || !measurementFrequency || !checkInChanged || preferenceMutation.isPending}
            onPress={handleSavePreferences}
          />
        </Card>

        <Card className="gap-4">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.hydration.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.hydration.description")}
            </AppText>
          </View>

          <View className="gap-1">
            <TextField
              label={t("settings.hydration.label")}
              keyboardType="decimal-pad"
              value={waterMlPerKg}
              onChangeText={(text) => {
                const next = sanitizeDecimalInput(text, DECIMAL_SEPARATOR);
                if (next !== null) setWaterMlPerKg(next);
              }}
              invalid={!isWaterValueValid}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("settings.hydration.recommendation", { min: String(WHO_WATER_ML_PER_KG_MIN), max: String(WHO_WATER_ML_PER_KG_MAX) })}
            </AppText>
          </View>

          {waterGoalMl > 0 && (
            <View className="rounded-md bg-muted px-3 py-2">
              <AppText variant="bodySm">
                {t("settings.hydration.preview", {
                  weight: String(user.weight),
                  ml: String(waterGoalMl),
                  liters: formatLiters(waterGoalMl),
                })}
              </AppText>
            </View>
          )}

          {waterPreferenceMutation.error && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {waterPreferenceMutation.error instanceof ApiError ? waterPreferenceMutation.error.message : t("settings.hydration.error")}
            </AppText>
          )}
          {waterPreferenceMutation.isSuccess && (
            <AppText variant="bodySm" color="primary">
              {t("settings.hydration.success")}
            </AppText>
          )}

          <Button
            label={waterPreferenceMutation.isPending ? t("common.saving") : t("common.save")}
            className="self-start"
            disabled={!isWaterValueValid || !waterChanged || waterPreferenceMutation.isPending}
            onPress={handleSaveWaterPreference}
          />
        </Card>

        <Card className="gap-3">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.weeklyFeedback.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.weeklyFeedback.description")}
            </AppText>
          </View>
          <View className="flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1 gap-0.5">
              <AppText variant="bodySm" style={{ fontFamily: fontFamily.semibold }}>
                {t("settings.weeklyFeedback.label")}
              </AppText>
              <AppText variant="caption" color="mutedForeground">
                {t("settings.weeklyFeedback.hint")}
              </AppText>
            </View>
            <Switch
              value={weeklyFeedback}
              onValueChange={(value) => {
                setWeeklyFeedback(value);
                weeklyFeedbackMutation.mutate({ weeklyFeedbackEnabled: value });
              }}
              trackColor={{ true: colors.primary, false: colors.muted }}
            />
          </View>
          {weeklyFeedbackMutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {t("settings.weeklyFeedback.error")}
            </AppText>
          )}
        </Card>

        <Card className="gap-3">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.measurementSystem.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.measurementSystem.description")}
            </AppText>
          </View>
          <Pressable
            onPress={() => setMeasurementSystemSheetOpen(true)}
            className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5"
          >
            <AppText variant="bodyMd">
              {t(measurementSystem === "METRIC" ? "settings.measurementSystem.metric" : "settings.measurementSystem.imperial")}
            </AppText>
            <ChevronDown size={16} color={colors.mutedForeground} />
          </Pressable>
          <AppText variant="caption" color="mutedForeground">
            {t("settings.measurementSystem.hint")}
          </AppText>
          {measurementSystemMutation.isError && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {t("settings.measurementSystem.error")}
            </AppText>
          )}
        </Card>

        <Card className="gap-4">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.stepsGoal.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.stepsGoal.description")}
            </AppText>
          </View>
          <View className="gap-1">
            <TextField
              label={t("settings.stepsGoal.label")}
              keyboardType="number-pad"
              value={stepsGoal}
              onChangeText={(text) => {
                const next = sanitizeIntegerInput(text);
                if (next !== null) setStepsGoal(next);
              }}
              invalid={!isStepsGoalValid}
            />
            <AppText variant="caption" color="mutedForeground">
              {t("settings.stepsGoal.hint")}
            </AppText>
          </View>

          {stepsGoalMutation.error && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {stepsGoalMutation.error instanceof ApiError ? stepsGoalMutation.error.message : t("settings.stepsGoal.error")}
            </AppText>
          )}
          {stepsGoalMutation.isSuccess && (
            <AppText variant="bodySm" color="primary">
              {t("settings.stepsGoal.success")}
            </AppText>
          )}

          <Button
            label={stepsGoalMutation.isPending ? t("common.saving") : t("common.save")}
            className="self-start"
            disabled={!isStepsGoalValid || !stepsGoalChanged || stepsGoalMutation.isPending}
            onPress={handleSaveStepsGoal}
          />
        </Card>

        <Card className="gap-4">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.bodyFat.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.bodyFat.description")}
            </AppText>
          </View>
          <View className="gap-1">
            <AppText variant="label">{t("settings.bodyFat.formulaLabel")}</AppText>
            <Pressable onPress={() => setBodyFatSheetOpen(true)} className="flex-row items-center justify-between rounded-md border border-input px-3 py-2.5">
              <AppText variant="bodyMd">
                {t(
                  bodyFatFormula === "MANUAL"
                    ? "settings.bodyFat.manual"
                    : bodyFatFormula === "SKINFOLD_3_SITE"
                      ? "settings.bodyFat.skinfold3Site"
                      : "settings.bodyFat.skinfold7Site",
                )}
              </AppText>
              <ChevronDown size={16} color={colors.mutedForeground} />
            </Pressable>
            <AppText variant="caption" color="mutedForeground">
              {t(
                bodyFatFormula === "MANUAL"
                  ? "settings.bodyFat.manualHint"
                  : bodyFatFormula === "SKINFOLD_3_SITE"
                    ? "settings.bodyFat.skinfold3SiteHint"
                    : "settings.bodyFat.skinfold7SiteHint",
              )}
            </AppText>
          </View>

          {bodyFatFormulaMutation.error && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {bodyFatFormulaMutation.error instanceof ApiError ? bodyFatFormulaMutation.error.message : t("settings.bodyFat.error")}
            </AppText>
          )}
          {bodyFatFormulaMutation.isSuccess && (
            <AppText variant="bodySm" color="primary">
              {t("settings.bodyFat.success")}
            </AppText>
          )}

          <Button
            label={bodyFatFormulaMutation.isPending ? t("common.saving") : t("common.save")}
            className="self-start"
            disabled={!bodyFatFormulaChanged || bodyFatFormulaMutation.isPending}
            onPress={handleSaveBodyFatFormula}
          />
        </Card>

        <Card className="gap-4">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.expenditure.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.expenditure.description")}
            </AppText>
          </View>
          <View className="flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1 gap-0.5">
              <AppText variant="bodySm" style={{ fontFamily: fontFamily.semibold }}>
                {t("settings.expenditure.stepsLabel")}
              </AppText>
              <AppText variant="caption" color="mutedForeground">
                {t("settings.expenditure.stepsHint")}
              </AppText>
            </View>
            <Switch value={includeSteps} onValueChange={setIncludeSteps} trackColor={{ true: colors.primary, false: colors.muted }} />
          </View>

          {expenditurePreferenceMutation.error && (
            <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
              {expenditurePreferenceMutation.error instanceof ApiError ? expenditurePreferenceMutation.error.message : t("settings.expenditure.error")}
            </AppText>
          )}
          {expenditurePreferenceMutation.isSuccess && (
            <AppText variant="bodySm" color="primary">
              {t("settings.expenditure.success")}
            </AppText>
          )}

          <Button
            label={expenditurePreferenceMutation.isPending ? t("common.saving") : t("common.save")}
            className="self-start"
            disabled={!includeStepsChanged || expenditurePreferenceMutation.isPending}
            onPress={handleSaveExpenditurePreference}
          />
        </Card>

        <Button
          label={t("common.logout")}
          variant="secondary"
          icon={<LogOut size={16} color={colors.foreground} />}
          onPress={() => void logout()}
        />

        <Card className="gap-3">
          <View className="gap-0.5">
            <AppText variant="headingMd">{t("settings.deleteAccount.title")}</AppText>
            <AppText variant="caption" color="mutedForeground">
              {t("settings.deleteAccount.description")}
            </AppText>
          </View>
          <Button label={t("settings.deleteAccount.trigger")} variant="destructive" onPress={() => setDeleteSheetOpen(true)} />
        </Card>
      </ScrollView>

      <OptionListSheet
        open={languageSheetOpen}
        onOpenChange={setLanguageSheetOpen}
        options={[
          { value: "PT" as Locale, label: t("languageSwitcher.pt") },
          { value: "EN" as Locale, label: t("languageSwitcher.en") },
        ]}
        value={locale}
        onSelect={handleLanguageChange}
      />

      <OptionListSheet
        open={weekdaySheetOpen}
        onOpenChange={setWeekdaySheetOpen}
        options={WEEKDAY_OPTIONS.map((option) => ({ value: option.value, label: t(`dayOfWeek.${option.value}`) }))}
        value={checkInWeekday || "MONDAY"}
        onSelect={(value) => setCheckInWeekday(value)}
      />

      <OptionListSheet
        open={frequencySheetOpen}
        onOpenChange={setFrequencySheetOpen}
        options={MEASUREMENT_FREQUENCY_OPTIONS.map((option) => ({ value: option.value, label: t(`measurementFrequency.${option.value}.label`) }))}
        value={measurementFrequency || "EVERY_CHECKIN"}
        onSelect={(value) => setMeasurementFrequency(value)}
      />

      <OptionListSheet
        open={measurementSystemSheetOpen}
        onOpenChange={setMeasurementSystemSheetOpen}
        options={[
          { value: "METRIC" as MeasurementSystem, label: t("settings.measurementSystem.metric") },
          { value: "IMPERIAL" as MeasurementSystem, label: t("settings.measurementSystem.imperial") },
        ]}
        value={measurementSystem}
        onSelect={(value) => {
          if (value === measurementSystem) return;
          setMeasurementSystem(value);
          measurementSystemMutation.mutate({ measurementSystem: value });
        }}
      />

      <OptionListSheet
        open={bodyFatSheetOpen}
        onOpenChange={setBodyFatSheetOpen}
        options={[
          { value: "MANUAL" as BodyFatFormula, label: t("settings.bodyFat.manual") },
          { value: "SKINFOLD_3_SITE" as BodyFatFormula, label: t("settings.bodyFat.skinfold3Site") },
          { value: "SKINFOLD_7_SITE" as BodyFatFormula, label: t("settings.bodyFat.skinfold7Site") },
        ]}
        value={bodyFatFormula}
        onSelect={setBodyFatFormula}
      />

      <BottomSheet open={deleteSheetOpen} onOpenChange={(open) => !open && dismissDeleteSheet()}>
        <AppText variant="headingLg">{t("settings.deleteAccount.reasonTitle", { name: user.firstName })}</AppText>
        <AppText variant="bodySm" color="mutedForeground">
          {t("settings.deleteAccount.reasonDescription")}
        </AppText>

        <View className="gap-4">
          {DELETE_REASON_CODES.map((code) => {
            const active = deletionReason === code;
            return (
              <Pressable key={code} onPress={() => setDeletionReason(code)} className="flex-row items-center gap-3">
                <View
                  className="size-5 items-center justify-center rounded-full"
                  style={{ borderWidth: active ? 0 : 1, borderColor: colors.border, backgroundColor: active ? colors.primary : "transparent" }}
                >
                  {active && <View className="size-2 rounded-full" style={{ backgroundColor: colors.primaryForeground }} />}
                </View>
                <AppText variant="bodySm">{t(`settings.deleteAccount.reasonOptions.${code}`)}</AppText>
              </Pressable>
            );
          })}
        </View>

        <View className="gap-1.5">
          <AppText variant="label">{t("settings.deleteAccount.reasonDetailLabel")}</AppText>
          <TextInput
            multiline
            numberOfLines={3}
            maxLength={1000}
            value={deletionReasonDetail}
            onChangeText={setDeletionReasonDetail}
            placeholderTextColor={colors.mutedForeground}
            style={[textStyles.bodyMd, { color: colors.foreground, borderWidth: 1, borderColor: colors.input, borderRadius: 8, padding: 12, minHeight: 80, textAlignVertical: "top" }]}
          />
        </View>

        <Button
          label={t("settings.deleteAccount.continueAction")}
          variant="destructive"
          disabled={!deletionReason}
          onPress={() => {
            setDeleteSheetOpen(false);
            setConfirmSheetOpen(true);
          }}
        />
      </BottomSheet>

      <BottomSheet
        open={confirmSheetOpen}
        onOpenChange={(open) => !open && dismissConfirmSheet()}
        onShow={() => passwordRef.current?.focus()}
      >
        <AppText variant="headingMd">{t("settings.deleteAccount.dialogTitle")}</AppText>
        <AppText variant="bodySm" color="mutedForeground">
          {t("settings.deleteAccount.dialogDescription")}
        </AppText>
        <PasswordField
          ref={passwordRef}
          label={t("settings.deleteAccount.passwordLabel")}
          value={password}
          onChangeText={setPassword}
        />
        {deletionMutation.error && (
          <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
            {deletionMutation.error instanceof ApiError ? deletionMutation.error.message : t("settings.deleteAccount.error")}
          </AppText>
        )}
        <Button
          label={deletionMutation.isPending ? t("settings.deleteAccount.confirming") : t("settings.deleteAccount.confirm")}
          variant="destructive"
          disabled={!password || deletionMutation.isPending}
          onPress={() => deletionMutation.mutate({ password, reason: deletionReason, reasonDetail: deletionReasonDetail || undefined })}
        />
      </BottomSheet>
    </View>
  );
}
