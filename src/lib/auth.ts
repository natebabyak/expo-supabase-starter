import * as AppleAuthentication from "expo-apple-authentication";
import * as Application from "expo-application";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { GoogleOneTapSignIn, isSuccessResponse } from "react-native-nitro-google-signin";

import { env } from "./env";
import { t } from "./i18n";
import { reportError } from "./monitoring";
import { removePushToken } from "./push";
import { supabase } from "./supabase";

/** True for the account that app store reviewers use. See the release checklist. */
export const isReviewAccount = (email: string) =>
  !!env.reviewEmail && email.toLowerCase() === env.reviewEmail.toLowerCase();

/**
 * Emails a 6-digit code, creating the account if there isn't one. Supabase's
 * default email has a link instead, which opens the auth/callback screen.
 */
export async function sendCode(email: string) {
  if (isReviewAccount(email)) return;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: Linking.createURL("auth/callback") },
  });
  if (error) throw error;
}

export async function verifyCode(email: string, code: string) {
  const { error } = isReviewAccount(email)
    ? await supabase.auth.signInWithPassword({ email, password: code })
    : await supabase.auth.verifyOtp({ email, token: code, type: "email" });
  if (error) throw error;
}

/**
 * The provider gets the hashed nonce and puts it in the ID token. Supabase gets
 * the raw one, hashes it, and compares, so a stolen token can't be replayed.
 */
async function createNonce() {
  const raw = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
  return { raw, hashed };
}

const exchanges = new Map<string, Promise<void>>();

/**
 * Turns the code from a redirect into a session. On Android the same redirect
 * can reach both the browser session and Expo Router, and a code works only
 * once, so repeat calls share the first exchange.
 */
export function exchangeCode(code: string) {
  let exchange = exchanges.get(code);
  if (!exchange) {
    exchange = supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) throw error;
    });
    exchanges.set(code, exchange);
  }
  return exchange;
}

/** The Apple sheet. Resolves to null if the user closes it. */
async function showAppleSheet(options: AppleAuthentication.AppleAuthenticationSignInOptions) {
  try {
    return await AppleAuthentication.signInAsync(options);
  } catch (error) {
    if ((error as { code?: string }).code === "ERR_REQUEST_CANCELED") return null;
    throw error;
  }
}

/** Native sheet on iOS, browser OAuth elsewhere. Resolves quietly if cancelled. */
export async function signInWithApple() {
  if (Platform.OS !== "ios") return signInWithOAuth("apple");

  const nonce = await createNonce();
  const credential = await showAppleSheet({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: nonce.hashed,
  });
  if (!credential) return;
  if (!credential.identityToken) throw new Error(t.auth.signInFailed);

  const { error } = await supabase.auth.signInWithIdToken({
    provider: "apple",
    token: credential.identityToken,
    nonce: nonce.raw,
  });
  if (error) throw error;

  // Apple shares the name only on the first authorization, and never in the token.
  const { givenName, familyName } = credential.fullName ?? {};
  const fullName = [givenName, familyName].filter(Boolean).join(" ");
  if (fullName) {
    const { error: updateError } = await supabase.auth.updateUser({
      data: { full_name: fullName },
    });
    // The user is already signed in, so a missing name shouldn't look like a failure.
    if (updateError) reportError(updateError);
  }
}

/** Native Google sign-in on iOS and Android. Resolves quietly if cancelled. */
export async function signInWithGoogle() {
  const { googleWebClientId: webClientId, googleIosClientId: iosClientId } = env;
  if (!webClientId || (Platform.OS === "ios" && !iosClientId)) {
    throw new Error(t.auth.googleNotConfigured);
  }

  const nonce = await createNonce();
  GoogleOneTapSignIn.configure({ webClientId, iosClientId, nonce: nonce.hashed });
  await GoogleOneTapSignIn.checkPlayServices();

  // The button flow always asks Google for a new token. The silent `signIn()`
  // can return a cached one that carries an old nonce.
  const response = await GoogleOneTapSignIn.presentExplicitSignIn();
  if (!isSuccessResponse(response)) return;
  if (!response.data.idToken) throw new Error(t.auth.signInFailed);

  const { error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: response.data.idToken,
    nonce: nonce.raw,
  });
  if (error) throw error;
}

async function signInWithOAuth(provider: "apple") {
  const redirectTo = Linking.createURL("auth/callback");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== "success") return;

  const { queryParams } = Linking.parse(result.url);
  if (queryParams?.error) {
    throw new Error(String(queryParams.error_description ?? queryParams.error));
  }
  if (typeof queryParams?.code !== "string") throw new Error(t.auth.signInFailed);
  await exchangeCode(queryParams.code);
}

export async function signOut() {
  // Fails offline. The token then moves to whoever signs in here next.
  await removePushToken().catch(reportError);

  // "local" signs out this device only, not every session the user has.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;

  // Forget the Google account so the next sign-in shows the picker again.
  if (env.googleWebClientId) {
    try {
      GoogleOneTapSignIn.configure({
        webClientId: env.googleWebClientId,
        iosClientId: env.googleIosClientId,
      });
      await GoogleOneTapSignIn.signOut();
    } catch (error) {
      reportError(error);
    }
  }
}

/** Deletes the account for good, then signs out. */
export async function deleteAccount() {
  const { data } = await supabase.auth.getSession();
  const providers: string[] = data.session?.user.app_metadata.providers ?? [];

  // Revoking Apple's access takes a fresh code, so the sheet appears once more.
  let body = {};
  if (Platform.OS === "ios" && providers.includes("apple")) {
    const credential = await showAppleSheet({});
    if (!credential) return;
    body = {
      appleCode: credential.authorizationCode,
      appleClientId: Application.applicationId,
    };
  }

  const { error } = await supabase.functions.invoke("delete-account", { body });
  if (error) throw error;
  await signOut();
}
