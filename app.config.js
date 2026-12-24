// Adds the values from the environment to app.json.

/** "123.apps.googleusercontent.com" becomes "com.googleusercontent.apps.123". */
const reverseClientId = (clientId) => clientId.split(".").reverse().join(".");

/** @param {import("expo/config").ConfigContext} context */
module.exports = ({ config }) => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!iosClientId) return config;

  return {
    ...config,
    plugins: config.plugins.map((plugin) =>
      Array.isArray(plugin) && plugin[0] === "react-native-nitro-google-signin"
        ? [plugin[0], { ...plugin[1], iosUrlScheme: reverseClientId(iosClientId) }]
        : plugin,
    ),
  };
};
