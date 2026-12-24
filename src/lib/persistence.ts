// Saves fetched data to SQLite, so the app has something to show offline.
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistQueryClientOptions } from "@tanstack/react-query-persist-client";
import Storage from "expo-sqlite/kv-store";

import { CACHE_MAX_AGE } from "./query-client";
import { getStoredSession } from "./supabase";

const storagePersister = createAsyncStoragePersister({ storage: Storage });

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

/** The first part of the query keys that are saved. */
const SAVED = new Set(["notes", "profile"]);

export const persistOptions: Omit<PersistQueryClientOptions, "queryClient"> = {
  persister,
  maxAge: CACHE_MAX_AGE,
  // Change this when the shape of cached data changes, to discard old caches.
  buster: "1",
  dehydrateOptions: {
    // Keeps data whose latest refetch failed.
    shouldDehydrateQuery: ({ queryKey, state }) =>
      SAVED.has(queryKey[0] as string) && state.data !== undefined,
    shouldDehydrateMutation: () => false,
  },
};
