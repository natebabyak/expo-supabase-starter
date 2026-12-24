import { Field, handleSubmit, useForm } from "@formisch/react-native";
import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Button, FieldError, Typography, useToast } from "heroui-native";

import { FormField } from "@/components/form-field";
import { FormScreen } from "@/components/form-screen";
import { isReviewAccount, sendCode, verifyCode } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { CodeSchema, PasswordSchema } from "@/lib/schemas";

export default function VerifyCodeScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const isReview = isReviewAccount(email);
  const form = useForm({ schema: isReview ? PasswordSchema : CodeSchema });
  const { toast } = useToast();
  // Success creates a session, and the root layout moves to the home screen.
  const verify = useMutation({ mutationFn: (code: string) => verifyCode(email, code) });
  const resend = useMutation({
    mutationFn: () => sendCode(email),
    onSuccess: () => {
      toast.show(t.auth.resent);
    },
  });
  const submit = handleSubmit(form, ({ code }) => verify.mutateAsync(code));

  return (
    <FormScreen centered>
      <Typography>{isReview ? t.auth.enterCode : t.auth.sentTo(email)}</Typography>
      <Field of={form} path={["code"]}>
        {(field) => (
          <FormField
            {...field.props}
            testID="code"
            value={field.input}
            errors={field.errors}
            label={t.auth.code}
            secureTextEntry={isReview}
            keyboardType={isReview ? "default" : "number-pad"}
            autoComplete={isReview ? "off" : "one-time-code"}
            textContentType={isReview ? "password" : "oneTimeCode"}
            autoFocus
          />
        )}
      </Field>
      <FieldError isInvalid={!!form.errors}>{form.errors?.[0]}</FieldError>
      <FieldError isInvalid={!!resend.error}>{resend.error?.message}</FieldError>
      <Button testID="verify" isDisabled={form.isSubmitting || resend.isPending} onPress={submit}>
        {t.auth.verify}
      </Button>
      {!isReview && (
        <Button
          variant="ghost"
          isDisabled={form.isSubmitting || resend.isPending}
          onPress={() => resend.mutate()}
        >
          {t.auth.resend}
        </Button>
      )}
    </FormScreen>
  );
}
