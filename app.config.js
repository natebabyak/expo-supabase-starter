// Adds the values from the environment to app.json.

/** "123.apps.googleusercontent.com" becomes "com.googleusercontent.apps.123". */
const reverseClientId = (clientId) => clientId.split(".").reverse().join(".");

// Each variant has its own ID, so they install side by side. eas.json picks one
// with APP_VARIANT. Without it, this is the production app.
const VARIANTS = {
  development: { id: "dev", name: "Dev" },
  preview: { id: "preview", name: "Preview" },
};

/** @param {import("expo/config").ConfigContext} context */
module.exports = ({ config }) => {
  const variant = VARIANTS[process.env.APP_VARIANT];
  const withId = (value, separator) => (variant ? `${value}${separator}${variant.id}` : value);

  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  // Universal links and app links. See docs/universal-links.md.
  const domain = process.env.EXPO_PUBLIC_LINK_DOMAIN;
  // Written to app.json by `eas init`.
  const projectId = config.extra?.eas?.projectId;

  return {
    ...config,
    name: variant ? `${config.name} (${variant.name})` : config.name,
    scheme: withId(config.scheme, "-"),
    ios: {
      ...config.ios,
      bundleIdentifier: withId(config.ios.bundleIdentifier, "."),
      ...(domain && { associatedDomains: [`applinks:${domain}`] }),
    },
    android: {
      ...config.android,
      package: withId(config.android.package, "."),
      ...(domain && {
        intentFilters: [
          {
            action: "VIEW",
            autoVerify: true,
            data: [{ scheme: "https", host: domain }],
            category: ["BROWSABLE", "DEFAULT"],
          },
        ],
      }),
    },
    ...(projectId && { updates: { url: `https://u.expo.dev/${projectId}` } }),
    plugins: config.plugins.map((plugin) =>
      iosClientId && Array.isArray(plugin) && plugin[0] === "react-native-nitro-google-signin"
        ? [plugin[0], { ...plugin[1], iosUrlScheme: reverseClientId(iosClientId) }]
        : plugin,
    ),
  };
};
