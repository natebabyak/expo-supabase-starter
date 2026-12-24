import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useCallback, useEffect } from "react";

import type { CategoryId } from "./categories";
import type { Tables } from "./database.types";
import { queryClient } from "./query-client";
import { getStoredSession, supabase } from "./supabase";

export type Item = Tables<"items">;

export const listsQuery = queryOptions({
  queryKey: ["lists"],
  queryFn: async () => {
    // Also counts what each list still has to buy.
    const { data } = await supabase
      .from("lists")
      .select("*, items(count)")
      .eq("items.is_checked", false)
      .order("created_at")
      .throwOnError();
    return data;
  },
});

/** Resolves to null if the list doesn't exist or you aren't on it. */
export const listQuery = (listId: string) =>
  queryOptions({
    queryKey: ["list", listId],
    queryFn: async () => {
      const { data } = await supabase
        .from("lists")
        .select("*, list_members(count)")
        .eq("id", listId)
        .maybeSingle()
        .throwOnError();
      return data;
    },
  });

export const itemsQuery = (listId: string) =>
  queryOptions({
    queryKey: ["list", listId, "items"],
    queryFn: async () => {
      const { data } = await supabase
        .from("items")
        .select()
        .eq("list_id", listId)
        .order("created_at")
        .throwOnError();
      return data;
    },
  });

export async function createList(name: string) {
  // The ID is made here because the new row can't be read back in the same
  // request: the trigger that makes you a member hasn't run yet.
  const id = Crypto.randomUUID();
  await supabase.from("lists").insert({ id, name }).throwOnError();
  return id;
}

export async function joinList(code: string) {
  const { data } = await supabase.rpc("join_list", { code }).throwOnError();
  return data;
}

export async function leaveList(listId: string, userId: string) {
  await supabase
    .from("list_members")
    .delete()
    .match({ list_id: listId, user_id: userId })
    .throwOnError();
}

/** Matches the writes to one list's items that haven't finished. */
const pendingWrites = (listId: string) => ({
  mutationKey: ["items"],
  predicate: ({ state }: { state: { variables?: unknown } }) =>
    (state.variables as { listId: string } | undefined)?.listId === listId,
});

/**
 * A write to a list's items that shows on screen before the server confirms it.
 * Unsent writes are saved to the device, without their functions, so those are
 * registered here by key to be found again after a restart. That also means a
 * write can be sent twice, and has to be safe to repeat.
 */
function itemMutation<T>(
  action: string,
  write: (variables: T & { listId: string }) => PromiseLike<unknown>,
  apply: (items: Item[], variables: T & { listId: string }) => Item[],
) {
  const mutationKey = ["items", action];

  queryClient.setMutationDefaults(mutationKey, {
    mutationFn: async (variables: T & { listId: string }) => {
      // Without a fresh token the server would reject the write, so try later.
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Could not refresh your session.");
      await write(variables);
    },
    // Keep trying until the server answers. Only its errors have a code.
    retry: (_failureCount, error) =>
      !(error as { code?: string }).code && getStoredSession() !== null,
    onMutate: async (variables: T & { listId: string }) => {
      const { queryKey } = itemsQuery(variables.listId);
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, (items) => items && apply(items, variables));
    },
    // Wait for the last write, so a refetch doesn't overwrite pending changes.
    // This also undoes a change the server rejected.
    onSettled: (_data, _error, { listId }: T & { listId: string }) => {
      if (queryClient.isMutating(pendingWrites(listId)) === 1) {
        return queryClient.invalidateQueries({ queryKey: itemsQuery(listId).queryKey });
      }
    },
  });

  return function useItemMutation(listId: string) {
    const { mutate, error } = useMutation<void, Error, T & { listId: string }>({
      mutationKey,
      // Writes to one list run in order, even after being queued while offline.
      scope: { id: listId },
    });

    return {
      mutate: useCallback((variables: T) => mutate({ ...variables, listId }), [mutate, listId]),
      error,
    };
  };
}

export const useAddItem = itemMutation<{ id: string; name: string; category: CategoryId }>(
  "add",
  ({ id, listId, name, category }) =>
    supabase
      .from("items")
      // The item is already there if an earlier attempt got through.
      .upsert({ id, list_id: listId, name, category }, { ignoreDuplicates: true })
      .throwOnError(),
  (items, { id, listId, name, category }) => [
    ...items,
    {
      id,
      name,
      category,
      list_id: listId,
      is_checked: false,
      created_by: null,
      created_at: new Date().toISOString(),
    },
  ],
);

export const useToggleItem = itemMutation<{ item: Item }>(
  "toggle",
  ({ item }) =>
    supabase
      .from("items")
      .update({ is_checked: !item.is_checked })
      .eq("id", item.id)
      .throwOnError(),
  (items, { item: toggled }) =>
    items.map((item) =>
      item.id === toggled.id ? { ...item, is_checked: !toggled.is_checked } : item,
    ),
);

export const useDeleteItems = itemMutation<{ ids: string[] }>(
  "delete",
  ({ ids }) => supabase.from("items").delete().in("id", ids).throwOnError(),
  (items, { ids }) => items.filter((item) => !ids.includes(item.id)),
);

/** Refetches a list when anyone on it changes something. */
export function useListUpdates(listId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let isUnmounted = false;

    const refetch = () => {
      // Pending writes refetch when they finish.
      if (queryClient.isMutating(pendingWrites(listId))) return;
      void queryClient.invalidateQueries({ queryKey: listQuery(listId).queryKey });
    };

    async function subscribe() {
      // Private channels are authorized with the user's token.
      await supabase.realtime.setAuth();
      if (isUnmounted) return;
      channel = supabase
        .channel(`list:${listId}`, { config: { private: true } })
        .on("broadcast", { event: "changed" }, refetch)
        .subscribe((status) => {
          // Catch up on anything missed before (re)connecting.
          if (status === "SUBSCRIBED") refetch();
        });
    }
    void subscribe();

    return () => {
      isUnmounted = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [listId, queryClient]);
}
