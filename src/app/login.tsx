import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { Button, FieldError } from "heroui-native";

import { FormField } from "@/components/form-field";
import { FormScreen } from "@/components/form-screen";
import { LegalLinks } from "@/components/legal-links";
import { SocialSignIn } from "@/components/social-sign-in";
import { sendCode } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { useMarkInteractive } from "@/lib/monitoring";
import { EmailSchema } from "@/lib/schemas";

export default function LoginScreen() {
  const form = useForm({ schema: EmailSchema });
  const send = useMutation({ mutationFn: sendCode });
  useMarkInteractive();
  // Formisch shows an error thrown here in `form.errors`.
  const submit = handleSubmit(form, async ({ email }) => {
    await send.mutateAsync(email);
    router.push({ pathname: "/verify-code", params: { email } });
  });

  return (
    <FormScreen centered>
      <SocialSignIn disabled={form.isSubmitting} />
      <Field of={form} path={["email"]}>
        {(field) => (
          <FormField
            {...field.props}
            value={field.input}
            errors={field.errors}
            testID="login-email"
            label={t.auth.email}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            onSubmitEditing={submit}
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <Button testID="login" isDisabled={form.isSubmitting} onPress={submit}>
        {t.auth.continueWithEmail}
      </Button>
      <LegalLinks />
    </FormScreen>
  );
}
