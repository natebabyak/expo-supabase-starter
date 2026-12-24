import type { Session } from "@supabase/supabase-js";
import { createContext, type PropsWithChildren, use, useEffect, useState } from "react";

import { persister } from "@/lib/persistence";
import { queryClient } from "@/lib/query-client";
import { getStoredSession, supabase } from "@/lib/supabase";

type AuthState = {
  session: Session | null;
  /** True until we know whether someone is signed in. */
  isLoading: boolean;
  /** True after a password reset code or link, until a new password is saved. */
  isPasswordRecovery: boolean;
};

const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const value = use(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return value;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>(() => {
    // Open straight into the app with a stored session, even offline.
    const session = getStoredSession();
    return { session, isLoading: !session, isPasswordRecovery: false };
  });

  useEffect(() => {
    // Fires INITIAL_SESSION right away, so no separate getSession() call is needed.
    // Don't await other Supabase calls in here: it can deadlock the client.
    const { data } = supabase.auth.onAuthStateChange((event, currentSession) => {
      // No initial session can just mean it couldn't be refreshed yet.
      const session = currentSession ?? (event === "INITIAL_SESSION" ? getStoredSession() : null);

      setState((previous) => ({
        session,
        isLoading: false,
        isPasswordRecovery:
          event === "PASSWORD_RECOVERY" ||
          (previous.isPasswordRecovery && event !== "USER_UPDATED" && event !== "SIGNED_OUT"),
      }));

      // Don't show one user's cached data to the next.
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        void persister.removeClient();
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext value={state}>{children}</AuthContext>;
}
