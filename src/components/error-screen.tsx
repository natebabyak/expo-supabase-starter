import type { ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";

import { t } from "@/lib/i18n";
import { reportError } from "@/lib/monitoring";

// Uses only React Native components, because the providers may be what failed.
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    // The error may come before the app is ready to hide the splash screen.
    SplashScreen.hide();
    reportError(error);
  }, [error]);

  return (
    <View className="bg-background flex-1 items-center justify-center gap-4 p-6">
      <Text accessibilityRole="header" className="text-foreground text-xl font-semibold">
        {t.common.somethingWentWrong}
      </Text>
      {__DEV__ && <Text className="text-muted text-center">{error.message}</Text>}
      <Pressable accessibilityRole="button" className="p-3" onPress={() => void retry()}>
        <Text className="text-accent text-base font-semibold">{t.common.tryAgain}</Text>
      </Pressable>
    </View>
  );
}
