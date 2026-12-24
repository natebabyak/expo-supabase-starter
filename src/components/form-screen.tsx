import type { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

/** Scrollable, keyboard-aware container for forms. */
export function FormScreen({ children, centered }: PropsWithChildren<{ centered?: boolean }>) {
  return (
    <KeyboardAvoidingView
      behavior="padding"
      enabled={Platform.OS === "android"}
      className="bg-background flex-1"
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName={centered ? "grow justify-center p-6" : "p-6"}
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-md gap-4 self-center">{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
