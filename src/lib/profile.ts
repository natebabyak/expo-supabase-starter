import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

import { useAuth } from "@/providers/auth-provider";

import { reportError } from "./monitoring";
import { supabase } from "./supabase";

const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select()
        .eq("id", userId)
        .maybeSingle()
        .throwOnError();
      return data;
    },
  });

const avatars = () => supabase.storage.from("avatars");

/** The signed-in user's name and picture, filled in from sign-in until saved. */
export function useProfile() {
  const { session } = useAuth();
  const user = session!.user;
  const query = useQuery(profileQuery(user.id));
  const path = query.data?.avatar_path;

  return {
    ...query,
    email: user.email,
    // Sign-in metadata can be edited by the user, so only ever display it.
    name: query.data?.display_name ?? (user.user_metadata.full_name as string | undefined),
    avatarUrl: path
      ? avatars().getPublicUrl(path).data.publicUrl
      : (user.user_metadata.avatar_url as string | undefined),
  };
}

function useProfileMutation<T>(write: (userId: string, variables: T) => Promise<void>) {
  const { session } = useAuth();
  const userId = session!.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: T) => write(userId, variables),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileQuery(userId).queryKey }),
  });
}

export const useSaveName = () =>
  useProfileMutation(async (id, name: string) => {
    await supabase.from("profiles").upsert({ id, display_name: name }).throwOnError();
  });

/** Picks a square photo and uploads it. Does nothing if the picker is closed. */
export const useChangeAvatar = () =>
  useProfileMutation(async (id, oldPath: string | null) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    const contentType = asset.mimeType ?? "image/jpeg";

    // A new name each time, so no cache shows the old picture.
    const path = `${id}/${Crypto.randomUUID()}.${contentType.split("/")[1]}`;
    const { error } = await avatars().upload(path, await new File(asset.uri).arrayBuffer(), {
      contentType,
    });
    if (error) throw error;

    await supabase.from("profiles").upsert({ id, avatar_path: path }).throwOnError();
    if (oldPath) {
      const { error: removeError } = await avatars().remove([oldPath]);
      // The new picture is saved, so a leftover file isn't the user's problem.
      if (removeError) reportError(removeError);
    }
  });
