import * as AppleAuthentication from "expo-apple-authentication";
import { Button, Typography } from "heroui-native";
import { Platform, useColorScheme, View } from "react-native";
import { GoogleSignInButton } from "react-native-nitro-google-signin";

import { signInWithApple, signInWithGoogle } from "@/lib/auth";

type SocialSignInProps = {
  disabled: boolean;
  /** Runs a sign-in with the screen's pending and error handling. */
  onSignIn: (signIn: () => Promise<void>) => void;
};

export function SocialSignIn({ disabled, onSignIn }: SocialSignInProps) {
  const isDark = useColorScheme() === "dark";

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
            if (!disabled) onSignIn(signInWithApple);
          }}
        />
      ) : (
        <Button variant="outline" isDisabled={disabled} onPress={() => onSignIn(signInWithApple)}>
          Continue with Apple
        </Button>
      )}
      <GoogleSignInButton
        // Sign-in is handled by `signInWithGoogle`, not by the button itself.
        signInBehavior="none"
        size="wide"
        colorScheme={isDark ? "dark" : "light"}
        disabled={disabled}
        style={{ alignSelf: "center" }}
        onPress={() => onSignIn(signInWithGoogle)}
      />
      <Typography className="text-muted text-center">or</Typography>
    </View>
  );
}
