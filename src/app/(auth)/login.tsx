import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { Pressable, View } from "react-native";
import { loginUser } from "@/api/auth";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { BrandMark } from "@/components/auth/BrandMark";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { useLocale } from "@/i18n";
import { createLoginSchema, type LoginFormInput } from "@/lib/schemas/login";

export default function LoginScreen() {
  const auth = useAuth();
  const { t } = useLocale();

  const form = useForm<LoginFormInput>({
    resolver: zodResolver(createLoginSchema(t)),
    defaultValues: { email: "", password: "" },
  });

  const mutation = useMutation({
    mutationFn: loginUser,
    onSuccess: (data) => {
      void auth.login(data);
    },
  });

  function onSubmit(data: LoginFormInput) {
    mutation.mutate(data);
  }

  return (
    <AuthScreenLayout
      footer={
        <>
          <Button
            label={mutation.isPending ? t("login.submitting") : t("login.submit")}
            onPress={() => void form.handleSubmit(onSubmit)()}
            loading={mutation.isPending}
            className="min-h-12"
          />
          <View className="flex-row items-center justify-center gap-1">
            <AppText variant="bodySm" color="mutedForeground">
              {t("login.noAccount")}
            </AppText>
            <Link href="/register">
              <AppText variant="bodySm" color="primary">
                {t("login.createAccount")}
              </AppText>
            </Link>
          </View>
        </>
      }
    >
      <View className="items-center gap-4 pb-2">
        <BrandMark />
        <AppText variant="headingXl">{t("login.title")}</AppText>
      </View>

      {auth.sessionExpired && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {t("login.sessionExpired")}
        </AppText>
      )}

      {mutation.isError && (
        <AppText variant="bodySm" color="destructive" accessibilityRole="alert">
          {mutation.error instanceof ApiError ? mutation.error.message : t("login.genericError")}
        </AppText>
      )}

      <View className="gap-4">
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <TextField
              label={t("login.emailLabel")}
              placeholder={t("common.emailPlaceholder")}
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

        <View className="gap-1.5">
          <Controller
            control={form.control}
            name="password"
            render={({ field, fieldState }) => (
              <PasswordField
                label={t("login.passwordLabel")}
                textContentType="password"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
          {/*
           * The prototype shows this link but has no reset-password
           * flow screens of its own, and the backend endpoints for it
           * (/auth/password-reset/*, already live for the web app)
           * aren't wired up on mobile yet — kept visual-only for now,
           * per the user's explicit call, until that flow is built.
           */}
          <Pressable className="self-end" onPress={() => {}}>
            <AppText variant="bodySm" color="primary">
              {t("login.forgotPassword")}
            </AppText>
          </Pressable>
        </View>
      </View>
    </AuthScreenLayout>
  );
}
