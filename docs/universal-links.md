# Universal links

These let `https://your.domain/notes/123` open the app. Expo Router matches the path to a screen.

1. Set `EXPO_PUBLIC_LINK_DOMAIN` (just the domain) for each environment, and rebuild.
2. Serve `https://<domain>/.well-known/apple-app-site-association` as JSON:

   ```json
   {
     "applinks": {
       "details": [{ "appIDs": ["<TEAM_ID>.<bundle id>"], "components": [{ "/": "/notes/*" }] }]
     }
   }
   ```

3. Serve `https://<domain>/.well-known/assetlinks.json`:

   ```json
   [
     {
       "relation": ["delegate_permission/common.handle_all_urls"],
       "target": {
         "namespace": "android_app",
         "package_name": "<package>",
         "sha256_cert_fingerprints": ["<SHA-256 from Play App Signing>"]
       }
     }
   ]
   ```

See the [Expo guides](https://docs.expo.dev/linking/overview/) to test them.
