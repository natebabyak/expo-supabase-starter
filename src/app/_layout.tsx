import "../../global.css";
import { focusManager } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { HeroUINativeProvider } from "heroui-native";
import { useEffect } from "react";
import { AppState, type AppStateStatus, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { persistOptions } from "@/lib/persistence";
import { queryClient } from "@/lib/query-client";
import { AuthProvider, useAuth } from "@/providers/auth-provider";

// Stay on the splash screen until the stored session is read, to avoid a
// flash of the login screen.
void SplashScreen.preventAutoHideAsync();

// Refetch stale queries when the app returns to the foreground.
function onAppStateChange(status: AppStateStatus) {
  focusManager.setFocused(status === "active");
}

// Shown if a screen throws while rendering.
export { ErrorScreen as ErrorBoundary } from "@/components/error-screen";

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    const subscription = AppState.addEventListener("change", onAppStateChange);
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={persistOptions}
        // Send the changes that were still waiting when the app last closed.
        onSuccess={() => {
          void queryClient.resumePausedMutations();
        }}
      >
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

const sheetOptions = {
  presentation: "formSheet",
  headerShown: false,
  sheetAllowedDetents: "fitToContents",
  sheetGrabberVisible: true,
} as const;

function RootNavigator() {
  const { session, isLoading, isPasswordRecovery } = useAuth();

  useEffect(() => {
    if (!isLoading) SplashScreen.hide();
  }, [isLoading]);

  if (isLoading) return null;

  return (
    <Stack>
      <Stack.Protected guard={!!session && !isPasswordRecovery}>
        <Stack.Screen name="index" options={{ title: "Grocery lists" }} />
        <Stack.Screen
          name="lists/[id]"
          // Only the chevron, with no title beside it.
          options={{ title: "List", headerBackButtonDisplayMode: "minimal" }}
        />
        <Stack.Screen name="new-list" options={sheetOptions} />
        <Stack.Screen name="join-list" options={sheetOptions} />
        <Stack.Screen name="add-item" options={sheetOptions} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
      </Stack.Protected>

      <Stack.Protected guard={!!session && isPasswordRecovery}>
        <Stack.Screen name="reset-password" options={{ title: "Reset password" }} />
      </Stack.Protected>

      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" options={{ title: "Log in" }} />
        <Stack.Screen name="sign-up" options={{ title: "Sign up" }} />
        <Stack.Screen name="forgot-password" options={{ title: "Forgot password" }} />
        <Stack.Screen name="verify-code" options={{ title: "Check your email" }} />
      </Stack.Protected>

      {/* Always reachable. Keep last so it's never the fallback screen. */}
      <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
    </Stack>
  );
}
