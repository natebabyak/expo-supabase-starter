// Sends a push notification to every device a user is signed in on. Only your
// own server code can call it, with the project's secret key:
//
//   curl -X POST "$SUPABASE_URL/functions/v1/send-push" \
//     -H "apikey: $SUPABASE_SECRET_KEY" \
//     -d '{"userId": "...", "title": "Hello", "body": "World", "url": "/settings"}'
import { withSupabase } from "@supabase/server";

type Payload = {
  userId: string;
  title: string;
  body: string;
  /** The screen to open when the notification is tapped. */
  url?: string;
};

type Ticket = { status: "ok" | "error"; details?: { error?: string } };

export default {
  fetch: withSupabase({ auth: "secret" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }
    const { userId, title, body, url } = (await req.json().catch(() => ({}))) as Partial<Payload>;
    if (!userId || !title || !body) {
      return Response.json({ error: "userId, title, and body are required" }, { status: 400 });
    }

    const { data, error } = await ctx.supabaseAdmin
      .from("push_tokens")
      .select("token")
      .eq("user_id", userId);
    if (error) {
      console.error("Could not read the push tokens:", error.message);
      return Response.json({ error: "Could not send" }, { status: 500 });
    }

    const tokens = data.map((row) => row.token as string);
    const unregistered: string[] = [];
    let sent = 0;

    // The push service takes at most 100 messages at a time.
    for (let start = 0; start < tokens.length; start += 100) {
      const batch = tokens.slice(start, start + 100);
      const response = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          batch.map((to) => ({ to, title, body, data: url ? { url } : undefined })),
        ),
      });
      if (!response.ok) {
        console.error("The push service rejected the request:", response.status);
        return Response.json({ error: "Could not send" }, { status: 502 });
      }

      const tickets = ((await response.json()) as { data: Ticket[] }).data;
      tickets.forEach((ticket, index) => {
        if (ticket.status === "ok") sent += 1;
        else if (ticket.details?.error === "DeviceNotRegistered") unregistered.push(batch[index]);
      });
    }

    // Forget devices that uninstalled the app.
    if (unregistered.length > 0) {
      await ctx.supabaseAdmin.from("push_tokens").delete().in("token", unregistered);
    }

    return Response.json({ sent });
  }),
};
