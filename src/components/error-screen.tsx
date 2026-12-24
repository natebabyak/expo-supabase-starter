import type { ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";

// Uses only React Native components, because the providers may be what failed.
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  // The error may come before the app is ready to hide the splash screen.
  useEffect(() => {
    SplashScreen.hide();
  }, []);

  return (
    <View className="bg-background flex-1 items-center justify-center gap-4 p-6">
      <Text accessibilityRole="header" className="text-foreground text-xl font-semibold">
        Something went wrong
      </Text>
      {__DEV__ && <Text className="text-muted text-center">{error.message}</Text>}
      <Pressable accessibilityRole="button" className="p-3" onPress={() => void retry()}>
        <Text className="text-accent text-base font-semibold">Try again</Text>
      </Pressable>
    </View>
  );
}
