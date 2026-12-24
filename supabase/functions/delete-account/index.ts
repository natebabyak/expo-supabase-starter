// Deletes the signed-in user. Their rows go with them (see the foreign keys),
// and this removes their files and revokes their Apple token.
import { withSupabase } from "@supabase/server";

import { revokeAppleToken } from "./apple.ts";

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }
    // The ID comes from the verified token, so users can only delete themselves.
    const userId = ctx.userClaims!.id;

    const { appleCode, appleClientId } = (await req.json().catch(() => ({}))) as {
      appleCode?: string;
      appleClientId?: string;
    };
    if (appleCode && appleClientId) {
      // Apple being unreachable shouldn't stop someone from deleting their account.
      try {
        await revokeAppleToken(appleCode, appleClientId);
      } catch (error) {
        console.error("Could not revoke the Apple token:", error);
      }
    }

    const avatars = ctx.supabaseAdmin.storage.from("avatars");
    const { data: files, error: listError } = await avatars.list(userId);
    const removeError =
      listError ??
      (files?.length
        ? (await avatars.remove(files.map((file) => `${userId}/${file.name}`))).error
        : null);
    if (removeError) {
      console.error("Could not delete the user's files:", removeError.message);
      return Response.json({ error: "Could not delete the account" }, { status: 500 });
    }

    const { error } = await ctx.supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      console.error("Could not delete the user:", error.message);
      return Response.json({ error: "Could not delete the account" }, { status: 500 });
    }

    return Response.json({});
  }),
};
