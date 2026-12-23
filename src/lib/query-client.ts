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

export const queryClient = new QueryClient();
