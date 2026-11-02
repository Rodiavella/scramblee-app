import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { loginUser } from "@/api/auth";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { useLocale } from "@/i18n";
import { createLoginSchema, type LoginFormInput } from "@/lib/schemas/login";
import { colors } from "@/theme/colors";
import { textStyles } from "@/theme/typography";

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
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerClassName="flex-1 justify-center gap-6 px-6"
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-1">
          <Text style={[textStyles.headingXl, { color: colors.foreground }]}>
            {t("login.title")}
          </Text>
          <Text style={[textStyles.bodyMd, { color: colors.mutedForeground }]}>
            {t("login.description")}
          </Text>
        </View>

        {auth.sessionExpired && (
          <Text
            accessibilityRole="alert"
            style={[textStyles.bodySm, { color: colors.destructive }]}
          >
            {t("login.sessionExpired")}
          </Text>
        )}

        {mutation.isError && (
          <Text
            accessibilityRole="alert"
            style={[textStyles.bodySm, { color: colors.destructive }]}
          >
            {mutation.error instanceof ApiError
              ? mutation.error.message
              : t("login.genericError")}
          </Text>
        )}

        <View className="gap-4">
          <Controller
            control={form.control}
            name="email"
            render={({ field, fieldState }) => (
              <TextField
                label={t("login.emailLabel")}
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
        </View>

        <Button
          label={mutation.isPending ? t("login.submitting") : t("login.submit")}
          onPress={() => void form.handleSubmit(onSubmit)()}
          loading={mutation.isPending}
        />

        <View className="flex-row items-center justify-center gap-1">
          <Text style={[textStyles.bodySm, { color: colors.mutedForeground }]}>
            {t("login.noAccount")}
          </Text>
          <Link href="/register">
            <Text style={[textStyles.bodySm, { color: colors.primary }]}>
              {t("login.createAccount")}
            </Text>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
