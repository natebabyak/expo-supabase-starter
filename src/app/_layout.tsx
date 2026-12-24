import "../../global.css";
import { focusManager } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { ObserveRoot } from "expo-observe";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { HeroUINativeProvider } from "heroui-native";
import { useEffect } from "react";
import { AppState, type AppStateStatus, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { UpdateRequired } from "@/components/update-required";
import { t } from "@/lib/i18n";
import { setUpMonitoring } from "@/lib/monitoring";
import { persistOptions } from "@/lib/persistence";
import { restoreTheme, useHasOnboarded } from "@/lib/preferences";
import { queryClient } from "@/lib/query-client";
import { useIsUpdateRequired } from "@/lib/use-is-update-required";
import { usePushNotifications } from "@/lib/use-push-notifications";
import { AuthProvider, useAuth } from "@/providers/auth-provider";

setUpMonitoring();
restoreTheme();

// Stay on the splash screen until the stored session is read, to avoid a
// flash of the login screen.
void SplashScreen.preventAutoHideAsync();

// Refetch stale queries when the app returns to the foreground.
function onAppStateChange(status: AppStateStatus) {
  focusManager.setFocused(status === "active");
}

// Shown if a screen throws while rendering.
export { ErrorScreen as ErrorBoundary } from "@/components/error-screen";

function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    const subscription = AppState.addEventListener("change", onAppStateChange);
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <HeroUINativeProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
            <StatusBar style="auto" />
          </HeroUINativeProvider>
        </ThemeProvider>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}

export default ObserveRoot.wrap(RootLayout);

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const hasOnboarded = useHasOnboarded();
  const isUpdateRequired = useIsUpdateRequired();
  usePushNotifications(!!session && !isUpdateRequired);

  useEffect(() => {
    if (!isLoading) SplashScreen.hide();
  }, [isLoading]);

  if (isLoading) return null;
  if (isUpdateRequired) return <UpdateRequired />;

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="notes/[id]" />
        <Stack.Screen name="edit-profile" options={{ title: t.profile.edit }} />
      </Stack.Protected>

      <Stack.Protected guard={!session && !hasOnboarded}>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!session && hasOnboarded}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="verify-code" options={{ title: "" }} />
      </Stack.Protected>

      {/* Always reachable. Keep last so it's never the fallback screen. */}
      <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
    </Stack>
  );
}
