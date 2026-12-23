// Supabase Auth "Send Email" hook that delivers auth emails through Resend.
// https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook
import { Resend } from "resend";
import { Webhook } from "standardwebhooks";

import { buildEmails, type HookPayload } from "./emails.ts";

function requireEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

const resend = new Resend(requireEnv("RESEND_API_KEY"));
const from = requireEnv("RESEND_FROM_EMAIL");
const webhook = new Webhook(requireEnv("SEND_EMAIL_HOOK_SECRET").replace("v1,whsec_", ""));
const supabaseUrl = requireEnv("SUPABASE_URL");

function errorResponse(status: number, message: string) {
  return Response.json({ error: { http_code: status, message } }, { status });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return errorResponse(405, "Method not allowed");
  }

  const body = await req.text();
  let payload: HookPayload;
  try {
    payload = webhook.verify(body, Object.fromEntries(req.headers)) as HookPayload;
  } catch {
    return errorResponse(401, "Invalid webhook signature");
  }

  try {
    const emails = buildEmails(payload, supabaseUrl).map((email) => ({ from, ...email }));

    // The webhook id as idempotency key stops a retried hook from sending twice.
    const { error } = await resend.batch.send(emails, {
      idempotencyKey: req.headers.get("webhook-id") ?? undefined,
    });
    if (error) {
      console.error("Resend rejected auth email:", error.name, error.message);

      // Supabase Auth retries the hook only on 429 or 503 with a retry-after header.
      const isTemporary =
        error.statusCode === null ||
        error.statusCode >= 500 ||
        error.name === "rate_limit_exceeded" ||
        error.name === "concurrent_idempotent_requests";
      if (isTemporary) {
        const response = errorResponse(503, "Email service is temporarily unavailable");
        response.headers.set("retry-after", "true");
        return response;
      }
      return errorResponse(500, "Failed to send email");
    }
  } catch (error) {
    console.error("Failed to send auth email:", error);
    return errorResponse(500, "Failed to send email");
  }

  return Response.json({});
});
