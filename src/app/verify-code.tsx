import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Button, FieldError, Typography } from "heroui-native";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { getRedirectUrl } from "@/lib/auth";
import { VerifyCodeSchema } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

export default function VerifyCodeScreen() {
  const { email, type } = useLocalSearchParams<{ email: string; type: "signup" | "recovery" }>();
  const form = useForm({ schema: VerifyCodeSchema });

  const verify = useMutation({
    networkMode: "always",
    mutationFn: async (token: string) => {
      // Success creates a session, and the root layout moves to the next screen.
      const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: type === "recovery" ? "recovery" : "email",
      });
      if (error) throw error;
    },
  });

  const resend = useMutation({
    networkMode: "always",
    mutationFn: async () => {
      const redirectTo = getRedirectUrl();
      const { error } =
        type === "recovery"
          ? await supabase.auth.resetPasswordForEmail(email, { redirectTo })
          : await supabase.auth.resend({
              type: "signup",
              email,
              options: { emailRedirectTo: redirectTo },
            });
      if (error) throw error;
    },
  });

  const submit = handleSubmit(form, ({ code }) => verify.mutateAsync(code));

  return (
    <AuthScreen>
      <Typography>Enter the code we sent to {email}, or open the link in that email.</Typography>
      <Field of={form} path={["code"]}>
        {(field) => (
          <FormField
            {...field.props}
            value={field.input}
            errors={field.errors}
            label="Code"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <FieldError isInvalid={!!resend.error}>{resend.error?.message}</FieldError>
      <Button isDisabled={form.isSubmitting || resend.isPending} onPress={submit}>
        Verify
      </Button>
      <Button
        variant="ghost"
        isDisabled={form.isSubmitting || resend.isPending}
        onPress={() => resend.mutate()}
      >
        Resend email
      </Button>
    </AuthScreen>
  );
}
