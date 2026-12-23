import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

/** Refetches stale data when you come back to a screen. */
export function useRefreshOnFocus(queryKey: QueryKey) {
  const queryClient = useQueryClient();
  const isFirstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      // The query already fetches when the screen mounts.
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      void queryClient.refetchQueries({ queryKey, stale: true, type: "active" });
    }, [queryClient, queryKey]),
  );
}
