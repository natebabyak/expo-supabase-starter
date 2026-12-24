// Saves the React Query cache to SQLite, so lists open without a connection and
// changes made offline are still sent after the app is closed.
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type {
  PersistedClient,
  PersistQueryClientOptions,
} from "@tanstack/react-query-persist-client";
import Storage from "expo-sqlite/kv-store";

// Registers how to send saved changes, which has to happen before they're read.
import "./lists";
import { CACHE_MAX_AGE } from "./query-client";
import { getStoredSession } from "./supabase";

const storagePersister = createAsyncStoragePersister({ storage: Storage, serialize });

export const persister: typeof storagePersister = {
  ...storagePersister,
  restoreClient: async () => {
    // Never load data for someone who is no longer signed in.
    if (!getStoredSession()) {
      await storagePersister.removeClient();
      return undefined;
    }
    return storagePersister.restoreClient();
  },
};

export const persistOptions: Omit<PersistQueryClientOptions, "queryClient"> = {
  persister,
  maxAge: CACHE_MAX_AGE,
  // Change this when the shape of cached data changes, to discard old caches.
  buster: "1",
  dehydrateOptions: {
    // Keep data whose latest refetch failed.
    shouldDehydrateQuery: (query) => query.state.data !== undefined,
    // Only item writes can be resumed. Others, like sign-in, stay off disk.
    shouldDehydrateMutation: (mutation) =>
      mutation.options.mutationKey?.[0] === "items" && mutation.state.status === "pending",
  },
};

function serialize({ clientState, ...client }: PersistedClient) {
  return JSON.stringify({
    ...client,
    clientState: {
      queries: clientState.queries.map((query) => ({
        ...query,
        state: { ...query.state, status: "success", error: null },
      })),
      // Only paused writes are resumed, so save ones that were mid-request as paused.
      mutations: clientState.mutations.map((mutation) => ({
        ...mutation,
        state: { ...mutation.state, isPaused: true },
      })),
    },
  });
}
