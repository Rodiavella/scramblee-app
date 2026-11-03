import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  confirmEmailVerification,
  registerUser,
  startEmailVerification,
  type RegisterPayload,
} from "@/api/auth";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { OtpField } from "@/components/auth/OtpField";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { useLocale } from "@/i18n";
import { formatBirthDateInput } from "@/lib/birth-date";
import { formatNameInput } from "@/lib/person-name";
import {
  createAboutYouSchema,
  createEmailSchema,
  type AboutYouFormInput,
  type EmailFormInput,
} from "@/lib/schemas/register";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

const RESEND_COOLDOWN_SECONDS = 60;

type Phase = "email" | "code" | "about";

/**
 * Ported from fitmate-frontend's (auth)/register/page.tsx, trimmed:
 * no Google sign-up path, no tappable Terms/Privacy links (plain
 * disclaimer text only), and the OTP step is inlined here rather than a
 * generic reusable component (the web's "esqueci minha senha" reuse of
 * that component is a separate, not-yet-built mobile feature).
 */
export default function RegisterScreen() {
  const auth = useAuth();
  const { t, locale } = useLocale();

  const [phase, setPhase] = useState<Phase>("email");
  const [email, setEmail] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (phase !== "code") return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const cooldownSeconds = Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));

  const emailForm = useForm<EmailFormInput>({
    resolver: zodResolver(createEmailSchema(t)),
    defaultValues: { email: "" },
  });

  const aboutForm = useForm<AboutYouFormInput>({
    resolver: zodResolver(createAboutYouSchema(t)),
    defaultValues: { fullName: "", birthDate: "", password: "" },
  });

  const startMutation = useMutation({
    mutationFn: (payload: EmailFormInput) => startEmailVerification(payload.email, locale),
    onSuccess: (_, payload) => {
      setEmail(payload.email);
      setCode("");
      setCodeError(null);
      setResendAvailableAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
      setPhase("code");
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (otp: string) => confirmEmailVerification(email, otp),
    onSuccess: (data) => {
      setVerificationToken(data.verificationToken);
      setPhase("about");
    },
    onError: (error) => {
      setCodeError(error instanceof ApiError ? error.message : t("emailVerification.genericError"));
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPayload) => registerUser(payload),
    onSuccess: (data) => {
      void auth.login(data);
    },
  });

  const confirmingRef = useRef(false);
  function submitCode(otp: string) {
    if (otp.length !== 6 || confirmingRef.current) return;
    confirmingRef.current = true;
    setCodeError(null);
    confirmMutation.mutate(otp, {
      onSettled: () => {
        confirmingRef.current = false;
      },
    });
  }

  function onSubmitAbout(data: AboutYouFormInput) {
    registerMutation.mutate({
      email,
      verificationToken,
      fullName: data.fullName,
      birthDate: data.birthDate,
      password: data.password,
      acceptTerms: true,
      language: locale,
    });
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerClassName="flex-1 justify-center gap-6 px-6"
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[textStyles.headingXl, { color: colors.foreground }]}>
          {t("register.title")}
        </Text>

        {phase === "email" && (
          <View className="gap-4">
            {startMutation.isError && (
              <Text accessibilityRole="alert" style={[textStyles.bodySm, { color: colors.destructive }]}>
                {startMutation.error instanceof ApiError
                  ? startMutation.error.message
                  : t("register.emailGenericError")}
              </Text>
            )}

            <Controller
              control={emailForm.control}
              name="email"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("register.emailLabel")}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                />
              )}
            />

            <Button
              label={startMutation.isPending ? t("register.sendingCode") : t("register.continueButton")}
              onPress={() => void emailForm.handleSubmit((data) => startMutation.mutate(data))()}
              loading={startMutation.isPending}
            />

            <View className="flex-row items-center justify-center gap-1">
              <Text style={[textStyles.bodySm, { color: colors.mutedForeground }]}>
                {t("register.haveAccount")}
              </Text>
              <Link href="/login">
                <Text style={[textStyles.bodySm, { color: colors.primary }]}>
                  {t("register.loginLink")}
                </Text>
              </Link>
            </View>
          </View>
        )}

        {phase === "code" && (
          <View className="gap-6">
            <Text style={[textStyles.bodyMd, { color: colors.mutedForeground, textAlign: "center" }]}>
              {t("emailVerification.subtitle", { email })}
            </Text>

            <OtpField
              value={code}
              onChange={(value) => {
                setCode(value);
                setCodeError(null);
              }}
              invalid={!!codeError}
              onComplete={submitCode}
            />

            {codeError && (
              <Text accessibilityRole="alert" style={[textStyles.bodySm, { color: colors.destructive, textAlign: "center" }]}>
                {codeError}
              </Text>
            )}

            <Button
              label={confirmMutation.isPending ? t("emailVerification.confirming") : t("emailVerification.confirmButton")}
              onPress={() => submitCode(code)}
              loading={confirmMutation.isPending}
              disabled={code.length !== 6}
            />

            <View className="flex-row items-center justify-center gap-4">
              <Pressable
                disabled={cooldownSeconds > 0 || startMutation.isPending}
                onPress={() => startMutation.mutate({ email })}
              >
                <Text
                  style={[
                    textStyles.bodySm,
                    { color: cooldownSeconds > 0 ? colors.mutedForeground : colors.primary },
                  ]}
                >
                  {cooldownSeconds > 0
                    ? t("emailVerification.resendIn", { seconds: cooldownSeconds })
                    : t("emailVerification.resendButton")}
                </Text>
              </Pressable>
              <Pressable onPress={() => setPhase("email")}>
                <Text style={[textStyles.bodySm, { color: colors.primary }]}>
                  {t("emailVerification.changeEmail")}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {phase === "about" && (
          <View className="gap-4">
            <Text style={[textStyles.headingMd, { color: colors.foreground }]}>
              {t("register.aboutTitle")}
            </Text>

            {registerMutation.isError && (
              <Text accessibilityRole="alert" style={[textStyles.bodySm, { color: colors.destructive }]}>
                {registerMutation.error instanceof ApiError
                  ? registerMutation.error.message
                  : t("register.genericError")}
              </Text>
            )}

            <Controller
              control={aboutForm.control}
              name="fullName"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("register.fullNameLabel")}
                  autoCapitalize="words"
                  autoCorrect={false}
                  textContentType="name"
                  value={field.value}
                  onChangeText={(value) => field.onChange(formatNameInput(value))}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                />
              )}
            />

            <Controller
              control={aboutForm.control}
              name="birthDate"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("register.birthDateLabel")}
                  placeholder="DD/MM/AAAA"
                  keyboardType="number-pad"
                  textContentType="none"
                  value={field.value}
                  onChangeText={(value) => field.onChange(formatBirthDateInput(value))}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                />
              )}
            />

            <Controller
              control={aboutForm.control}
              name="password"
              render={({ field, fieldState }) => (
                <PasswordField
                  label={t("register.passwordLabel")}
                  textContentType="newPassword"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                />
              )}
            />

            <Text style={[textStyles.caption, { color: colors.mutedForeground }]}>
              {t("register.termsDisclaimer")}
            </Text>

            <Button
              label={registerMutation.isPending ? t("register.creatingAccount") : t("register.createAccountButton")}
              onPress={() => void aboutForm.handleSubmit(onSubmitAbout)()}
              loading={registerMutation.isPending}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
