import { isAuthApiError } from "@supabase/supabase-js";
import { Link, router } from "expo-router";
import { Button, Typography } from "heroui-native";
import { useState } from "react";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { SocialSignIn } from "@/components/social-sign-in";
import { getRedirectUrl } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useAction } from "@/lib/use-action";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { run, isPending, error } = useAction();

  async function logIn() {
    const address = email.trim();
    const { error } = await supabase.auth.signInWithPassword({ email: address, password });

    // Unconfirmed account: send a new code and let the user finish signing up.
    if (isAuthApiError(error) && error.code === "email_not_confirmed") {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: address,
        options: { emailRedirectTo: getRedirectUrl() },
      });
      if (resendError) throw resendError;
      router.push({ pathname: "/verify-code", params: { email: address, type: "signup" } });
      return;
    }
    if (error) throw error;
  }

  return (
    <AuthScreen>
      <SocialSignIn disabled={isPending} onSignIn={run} />
      <FormField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <FormField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
      />
      {error && <Typography className="text-danger">{error}</Typography>}
      <Button isDisabled={isPending || !email || !password} onPress={() => run(logIn)}>
        Log in
      </Button>
      <Link href="/forgot-password" asChild>
        <Button variant="ghost">Forgot password?</Button>
      </Link>
      <Link href="/sign-up" asChild>
        <Button variant="ghost">Create an account</Button>
      </Link>
    </AuthScreen>
  );
}
