import type { Session } from "@supabase/supabase-js";
import { createContext, type PropsWithChildren, use, useEffect, useState } from "react";

import { queryClient } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";

type AuthState = {
  session: Session | null;
  /** True until the stored session has been read. */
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
  const [state, setState] = useState<AuthState>({
    session: null,
    isLoading: true,
    isPasswordRecovery: false,
  });

  useEffect(() => {
    // Fires INITIAL_SESSION right away, so no separate getSession() call is needed.
    // Don't await other Supabase calls in here: it can deadlock the client.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setState((previous) => ({
        session,
        isLoading: false,
        isPasswordRecovery:
          event === "PASSWORD_RECOVERY" ||
          (previous.isPasswordRecovery && event !== "USER_UPDATED" && event !== "SIGNED_OUT"),
      }));

      // Don't show one user's cached data to the next.
      if (event === "SIGNED_OUT") queryClient.clear();
    });

    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext value={state}>{children}</AuthContext>;
}
