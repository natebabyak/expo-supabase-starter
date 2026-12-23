// supabase-js needs Web Crypto to create SHA-256 PKCE challenges. React Native
// doesn't provide it, and supabase-js would silently fall back to "plain".
import * as Crypto from "expo-crypto";

const webCrypto = (globalThis.crypto ?? {}) as unknown as Record<string, unknown>;

webCrypto.getRandomValues ??= Crypto.getRandomValues;
webCrypto.subtle ??= {
  digest: (_algorithm: "SHA-256", data: BufferSource) =>
    Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data),
};

if (!globalThis.crypto) {
  Object.defineProperty(globalThis, "crypto", { value: webCrypto });
}
