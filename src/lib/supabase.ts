import "expo-sqlite/localStorage/install";
import "./crypto-polyfill";
import { createClient, type Session } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

import type { Database } from "./database.types";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// The same key supabase-js picks by default, named so it can be read below.
const sessionKey = `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;

/**
 * The session saved on the device, which may have expired. supabase-js reports
 * no session when it can't refresh one offline, but keeps it in storage, and
 * removes it once you sign out or the server rejects it.
 */
export function getStoredSession(): Session | null {
  const stored = localStorage.getItem(sessionKey);
  return stored ? (JSON.parse(stored) as Session) : null;
}

export const supabase = createClient<Database>(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: localStorage,
    storageKey: sessionKey,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Deep links carry a one-time code instead of the session tokens.
    flowType: "pkce",
  },
});

// Refresh the session only while the app is in the foreground. Register once.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      void supabase.auth.startAutoRefresh();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  });
}
