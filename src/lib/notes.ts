import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import type { Tables } from "./database.types";
import { logEvent } from "./monitoring";
import { supabase } from "./supabase";

export type Note = Tables<"notes">;

export const notesQuery = queryOptions({
  queryKey: ["notes"],
  queryFn: async () => {
    const { data } = await supabase
      .from("notes")
      .select()
      .order("updated_at", { ascending: false })
      .throwOnError();
    return data;
  },
});

/** Creates the note, or updates it if the ID exists. */
export function useSaveNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (note: { id: string; title: string; body: string; isNew: boolean }) => {
      const { id, title, body, isNew } = note;
      if (isNew) {
        await supabase.from("notes").insert({ id, title, body }).throwOnError();
        logEvent("note.created");
      } else {
        await supabase.from("notes").update({ title, body }).eq("id", id).throwOnError();
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notesQuery.queryKey }),
  });
}

export function useDeleteNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("notes").delete().eq("id", id).throwOnError();
    },
    // Not awaited, so the editor can close before the note leaves the cache.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notesQuery.queryKey });
    },
  });
}
