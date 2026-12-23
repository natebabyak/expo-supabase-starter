import type { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

/** Scrollable, keyboard-aware container for the auth forms. */
export function AuthScreen({ children }: PropsWithChildren) {
  return (
    <KeyboardAvoidingView
      behavior="padding"
      enabled={Platform.OS === "android"}
      className="bg-background flex-1"
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="grow justify-center p-6"
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-md gap-4 self-center">{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
