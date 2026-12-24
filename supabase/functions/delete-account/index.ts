// Deletes the signed-in user. Their memberships go with them, and so does any
// list they were the last member of.
import { withSupabase } from "@supabase/server";

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }

    // The ID comes from the verified token, so users can only delete themselves.
    const { error } = await ctx.supabaseAdmin.auth.admin.deleteUser(ctx.userClaims!.id);
    if (error) {
      console.error("Could not delete the user:", error.message);
      return Response.json({ error: "Could not delete the account" }, { status: 500 });
    }

    return Response.json({});
  }),
};
