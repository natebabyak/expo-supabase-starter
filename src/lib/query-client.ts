import { onlineManager, QueryClient } from "@tanstack/react-query";
import * as Network from "expo-network";

// Pause queries while offline and refetch when the connection returns.
onlineManager.setEventListener((setOnline) => {
  let initialized = false;

  const subscription = Network.addNetworkStateListener((state) => {
    initialized = true;
    setOnline(!!state.isConnected);
  });

  Network.getNetworkStateAsync()
    .then((state) => {
      if (!initialized) {
        setOnline(!!state.isConnected);
      }
    })
    .catch(() => {
      // Can reject on some platforms; the listener still reports changes.
    });

  return () => subscription.remove();
});

/** How long cached data is kept on the device. */
export const CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    // Data dropped from memory is dropped from disk too, so keep it as long.
    queries: { gcTime: CACHE_MAX_AGE },
    // Fail right away when offline, instead of waiting without saying so.
    mutations: { networkMode: "always" },
  },
});
