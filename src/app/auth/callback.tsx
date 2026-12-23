import { Link, Redirect, useLocalSearchParams } from "expo-router";
import { Button, Spinner, Typography } from "heroui-native";
import { useEffect, useState } from "react";

import { AuthScreen } from "@/components/auth-screen";
import { exchangeCode } from "@/lib/auth";
import { useAuth } from "@/providers/auth-provider";

/** Target of the deep links in auth emails and OAuth redirects. */
export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const { session, isPasswordRecovery } = useAuth();
  const [isDone, setIsDone] = useState(false);
  const [exchangeError, setExchangeError] = useState<string | null>(null);

  useEffect(() => {
    if (!params.code) return;
    exchangeCode(params.code)
      .then(() => setIsDone(true))
      .catch((error: Error) => setExchangeError(error.message));
  }, [params.code]);

  const error = params.error_description ?? exchangeError;

  if (!error && (isDone || !params.code)) {
    if (isPasswordRecovery) return <Redirect href="/reset-password" />;
    return <Redirect href={session ? "/" : "/login"} />;
  }

  return (
    <AuthScreen>
      {error ? (
        <>
          <Typography className="text-danger">{error}</Typography>
          <Typography>
            Email links only work on the device that requested them. You can use the code from the
            email instead.
          </Typography>
          <Link href={session ? "/" : "/login"} replace asChild>
            <Button>Continue</Button>
          </Link>
        </>
      ) : (
        <Spinner className="self-center" />
      )}
    </AuthScreen>
  );
}
