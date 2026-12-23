import { router } from "expo-router";
import { Button, Typography } from "heroui-native";
import { useState } from "react";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { SocialSignIn } from "@/components/social-sign-in";
import { getRedirectUrl } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useAction } from "@/lib/use-action";

export default function SignUpScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { run, isPending, error } = useAction();

  async function signUp() {
    const address = email.trim();
    const { data, error } = await supabase.auth.signUp({
      email: address,
      password,
      options: { emailRedirectTo: getRedirectUrl() },
    });
    if (error) throw error;

    // A session here means email confirmation is off and the user is signed in.
    if (!data.session) {
      router.push({ pathname: "/verify-code", params: { email: address, type: "signup" } });
    }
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
        autoComplete="new-password"
        textContentType="newPassword"
      />
      {error && <Typography className="text-danger">{error}</Typography>}
      <Button isDisabled={isPending || !email || !password} onPress={() => run(signUp)}>
        Sign up
      </Button>
    </AuthScreen>
  );
}
