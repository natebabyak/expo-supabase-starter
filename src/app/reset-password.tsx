import { Button, Typography } from "heroui-native";
import { useState } from "react";

import { AuthScreen } from "@/components/auth-screen";
import { FormField } from "@/components/form-field";
import { signOut } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useAction } from "@/lib/use-action";

export default function ResetPasswordScreen() {
  const [password, setPassword] = useState("");
  const { run, isPending, error } = useAction();

  async function savePassword() {
    // Success ends the recovery state, and the root layout moves to the home screen.
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }

  return (
    <AuthScreen>
      <FormField
        label="New password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      {error && <Typography className="text-danger">{error}</Typography>}
      <Button isDisabled={isPending || !password} onPress={() => run(savePassword)}>
        Save password
      </Button>
      <Button variant="ghost" isDisabled={isPending} onPress={() => run(signOut)}>
        Cancel
      </Button>
    </AuthScreen>
  );
}
