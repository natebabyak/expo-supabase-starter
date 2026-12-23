import { router } from "expo-router";
import { Button, Typography } from "heroui-native";
import { useState } from "react";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { getRedirectUrl } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useAction } from "@/lib/use-action";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const { run, isPending, error } = useAction();

  async function sendCode() {
    const address = email.trim();
    const { error } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: getRedirectUrl(),
    });
    if (error) throw error;
    router.push({ pathname: "/verify-code", params: { email: address, type: "recovery" } });
  }

  return (
    <AuthScreen>
      <FormField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      {error && <Typography className="text-danger">{error}</Typography>}
      <Button isDisabled={isPending || !email} onPress={() => run(sendCode)}>
        Send reset email
      </Button>
    </AuthScreen>
  );
}
