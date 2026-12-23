import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useEffect } from "react";

import type { CategoryId } from "./categories";
import type { Tables } from "./database.types";
import { supabase } from "./supabase";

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

/** A write to a list's items that shows on screen before the server confirms it. */
function useItemMutation<T>(
  listId: string,
  write: (variables: T) => PromiseLike<unknown>,
  apply: (items: Item[], variables: T) => Item[],
) {
  const queryClient = useQueryClient();
  const { queryKey } = itemsQuery(listId);

  return useMutation({
    mutationKey: queryKey,
    // Writes to one list run in order, even after being queued while offline.
    scope: { id: listId },
    mutationFn: async (variables: T) => {
      await write(variables);
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (items) => items && apply(items, variables));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
    },
    // Wait for the last write, so a refetch doesn't overwrite pending changes.
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: queryKey }) === 1) {
        return queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

export function useAddItem(listId: string) {
  return useItemMutation<{ id: string; name: string; category: CategoryId }>(
    listId,
    ({ id, name, category }) =>
      supabase.from("items").insert({ id, list_id: listId, name, category }).throwOnError(),
    (items, { id, name, category }) => [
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
}

export function useToggleItem(listId: string) {
  return useItemMutation<Item>(
    listId,
    ({ id, is_checked }) =>
      supabase.from("items").update({ is_checked: !is_checked }).eq("id", id).throwOnError(),
    (items, { id, is_checked }) =>
      items.map((item) => (item.id === id ? { ...item, is_checked: !is_checked } : item)),
  );
}

export function useDeleteItems(listId: string) {
  return useItemMutation<string[]>(
    listId,
    (ids) => supabase.from("items").delete().in("id", ids).throwOnError(),
    (items, ids) => items.filter((item) => !ids.includes(item.id)),
  );
}

/** Refetches a list when anyone on it changes something. */
export function useListUpdates(listId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let isUnmounted = false;

    const refetch = () => {
      // Pending writes refetch when they finish.
      if (queryClient.isMutating({ mutationKey: itemsQuery(listId).queryKey })) return;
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
