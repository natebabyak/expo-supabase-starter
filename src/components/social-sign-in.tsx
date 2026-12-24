import { useMutation } from "@tanstack/react-query";
import * as AppleAuthentication from "expo-apple-authentication";
import { Button, FieldError, Typography } from "heroui-native";
import { Platform, useColorScheme, View } from "react-native";
import { GoogleSignInButton } from "react-native-nitro-google-signin";

import { signInWithApple, signInWithGoogle } from "@/lib/auth";
import { t } from "@/lib/i18n";

export function SocialSignIn({ disabled }: { disabled: boolean }) {
  const isDark = useColorScheme() === "dark";
  const social = useMutation({
    mutationFn: (signIn: () => Promise<void>) => signIn(),
    networkMode: "always",
  });
  const isDisabled = disabled || social.isPending;

  return (
    <View className="gap-3">
      {Platform.OS === "ios" ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={
            isDark
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={24}
          style={{ width: "100%", height: 48 }}
          onPress={() => {
            if (!isDisabled) social.mutate(signInWithApple);
          }}
        />
      ) : (
        <Button
          variant="outline"
          isDisabled={isDisabled}
          onPress={() => social.mutate(signInWithApple)}
        >
          {t.auth.continueWithApple}
        </Button>
      )}
      <GoogleSignInButton
        // Sign-in is handled by `signInWithGoogle`, not by the button itself.
        signInBehavior="none"
        size="wide"
        colorScheme={isDark ? "dark" : "light"}
        disabled={isDisabled}
        style={{ alignSelf: "center" }}
        onPress={() => social.mutate(signInWithGoogle)}
      />
      <FieldError isInvalid={!!social.error}>{social.error?.message}</FieldError>
      <Typography className="text-muted text-center">{t.auth.or}</Typography>
    </View>
  );
}
