// Apple requires apps with Sign in with Apple to revoke the user's tokens when
// they delete their account.
// https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple
import { importPKCS8, SignJWT } from "jose";

/** Does nothing, with a warning, until the APPLE_* secrets are set. */
export async function revokeAppleToken(code: string, clientId: string) {
  const teamId = Deno.env.get("APPLE_TEAM_ID");
  const keyId = Deno.env.get("APPLE_KEY_ID");
  const privateKey = Deno.env.get("APPLE_PRIVATE_KEY");
  const clientIds = Deno.env.get("APPLE_CLIENT_IDS")?.split(",") ?? [];
  if (!teamId || !keyId || !privateKey || clientIds.length === 0) {
    console.warn("Apple token not revoked: the APPLE_* secrets are not set.");
    return;
  }
  if (!clientIds.includes(clientId)) {
    throw new Error(`${clientId} is not in APPLE_CLIENT_IDS`);
  }

  const clientSecret = await new SignJWT()
    .setProtectedHeader({ alg: "ES256", kid: keyId })
    .setIssuer(teamId)
    .setSubject(clientId)
    .setAudience("https://appleid.apple.com")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(await importPKCS8(privateKey.replaceAll("\\n", "\n"), "ES256"));

  async function call(path: string, params: Record<string, string>) {
    const response = await fetch(`https://appleid.apple.com/auth/${path}`, {
      method: "POST",
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        ...params,
      }),
    });
    if (!response.ok) throw new Error(`Apple /${path} returned ${response.status}`);
    return response;
  }

  const tokens = await call("token", { grant_type: "authorization_code", code });
  const { refresh_token } = (await tokens.json()) as { refresh_token: string };
  await call("revoke", { token: refresh_token, token_type_hint: "refresh_token" });
}
