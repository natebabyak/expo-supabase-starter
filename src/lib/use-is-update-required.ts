import { useQuery } from "@tanstack/react-query";
import * as Application from "expo-application";
import { Platform } from "react-native";

import { supabase } from "./supabase";
import { isOlder } from "./version";

/**
 * True when this build is older than the minimum in the app_versions table. If
 * that can't be read, the app carries on.
 */
export function useIsUpdateRequired() {
  const { data: minimum } = useQuery({
    queryKey: ["minimum-version"],
    queryFn: async () => {
      const { data } = await supabase
        .from("app_versions")
        .select("min_version")
        .eq("platform", Platform.OS)
        .maybeSingle()
        .throwOnError();
      return data?.min_version ?? null;
    },
  });
  const current = Application.nativeApplicationVersion;
  return !!minimum && !!current && isOlder(current, minimum);
}
