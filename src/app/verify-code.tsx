import { useLocalSearchParams } from "expo-router";
import { Button, Typography } from "heroui-native";
import { useState } from "react";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { getRedirectUrl } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useAction } from "@/lib/use-action";

export default function VerifyCodeScreen() {
  const { email, type } = useLocalSearchParams<{ email: string; type: "signup" | "recovery" }>();
  const [code, setCode] = useState("");
  const { run, isPending, error } = useAction();

  async function verify() {
    // Success creates a session, and the root layout moves to the next screen.
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code.trim(),
      type: type === "recovery" ? "recovery" : "email",
    });
    if (error) throw error;
  }

  async function resend() {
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
  }

  return (
    <AuthScreen>
      <Typography>Enter the code we sent to {email}, or open the link in that email.</Typography>
      <FormField
        label="Code"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
      />
      {error && <Typography className="text-danger">{error}</Typography>}
      <Button isDisabled={isPending || !code} onPress={() => run(verify)}>
        Verify
      </Button>
      <Button variant="ghost" isDisabled={isPending} onPress={() => run(resend)}>
        Resend email
      </Button>
    </AuthScreen>
  );
}
