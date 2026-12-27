import { useQuery } from "@tanstack/react-query";
import { Link, Redirect, useLocalSearchParams } from "expo-router";
import { Button, Typography } from "heroui-native";

import { FormScreen } from "@/components/form-screen";
import { Loading } from "@/components/states";
import { exchangeCode } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { useAuth } from "@/providers/auth-provider";

/** Target of the link in a sign-in email, and of Sign in with Apple on Android. */
export default function AuthCallbackScreen() {
  const { code, error_description } = useLocalSearchParams<{
    code?: string;
    error_description?: string;
  }>();
  const { session } = useAuth();
  const home = session ? "/" : "/login";
  const exchange = useQuery({
    queryKey: ["auth-code", code],
    queryFn: async () => {
      await exchangeCode(code!);
      return true;
    },
    enabled: !!code,
    // A code works only once.
    retry: false,
    staleTime: Infinity,
  });
  const error = error_description ?? exchange.error?.message;

  if (!error && (exchange.isSuccess || !code)) return <Redirect href={home} />;

  return (
    <FormScreen centered>
      {error ? (
        <>
          <Typography className="text-danger">{error}</Typography>
          <Link href={home} replace asChild>
            <Button>{t.notFound.home}</Button>
          </Link>
        </>
      ) : (
        <Loading />
      )}
    </FormScreen>
  );
}
