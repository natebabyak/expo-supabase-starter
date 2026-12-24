import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { GoogleOneTapSignIn, isSuccessResponse } from "react-native-nitro-google-signin";

import { env } from "./env";
import { supabase } from "./supabase";

/** Where Supabase sends the user back to. Must be in the Auth redirect allow list. */
export const getRedirectUrl = () => Linking.createURL("auth/callback");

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

/** Native sheet on iOS, browser OAuth elsewhere. Resolves quietly if cancelled. */
export async function signInWithApple() {
  if (Platform.OS !== "ios") {
    return signInWithOAuth("apple");
  }

  const nonce = await createNonce();
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: nonce.hashed,
    });
  } catch (error) {
    if ((error as { code?: string }).code === "ERR_REQUEST_CANCELED") return;
    throw error;
  }
  if (!credential.identityToken) {
    throw new Error("Apple did not return an identity token.");
  }

  const { error } = await supabase.auth.signInWithIdToken({
    provider: "apple",
    token: credential.identityToken,
    nonce: nonce.raw,
  });
  if (error) throw error;

  // Apple shares the name only on the first authorization, and never in the token.
  const { givenName, middleName, familyName } = credential.fullName ?? {};
  const fullName = [givenName, middleName, familyName].filter(Boolean).join(" ");
  if (fullName) {
    const { error: updateError } = await supabase.auth.updateUser({
      data: { full_name: fullName, given_name: givenName, family_name: familyName },
    });
    // The user is already signed in, so a missing name shouldn't look like a failure.
    if (updateError) console.warn("Could not save the Apple name:", updateError.message);
  }
}

/** Native Google sign-in on iOS and Android. Resolves quietly if cancelled. */
export async function signInWithGoogle() {
  const { googleWebClientId: webClientId, googleIosClientId: iosClientId } = env;
  if (!webClientId || (Platform.OS === "ios" && !iosClientId)) {
    throw new Error("Google sign-in is not configured. Set the client IDs in .env.");
  }

  const nonce = await createNonce();
  GoogleOneTapSignIn.configure({ webClientId, iosClientId, nonce: nonce.hashed });
  await GoogleOneTapSignIn.checkPlayServices();

  // The button flow always asks Google for a new token. The silent `signIn()`
  // can return a cached one that carries an old nonce.
  const response = await GoogleOneTapSignIn.presentExplicitSignIn();
  if (!isSuccessResponse(response)) return;
  if (!response.data.idToken) {
    throw new Error("Google did not return an ID token.");
  }

  const { error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: response.data.idToken,
    nonce: nonce.raw,
  });
  if (error) throw error;
}

async function signInWithOAuth(provider: "apple") {
  const redirectTo = getRedirectUrl();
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
  if (typeof queryParams?.code !== "string") {
    throw new Error("The sign-in redirect did not include a code.");
  }
  await exchangeCode(queryParams.code);
}

export async function signOut() {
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
      console.warn("Could not sign out of Google:", error);
    }
  }
}

/** Deletes the account for good, then signs out. */
export async function deleteAccount() {
  const { error } = await supabase.functions.invoke("delete-account", { method: "POST" });
  if (error) throw error;
  await signOut();
}
