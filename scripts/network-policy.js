// VULN-005: decides whether an Android build may send plain HTTP (cleartext) traffic.
// Only builds that talk to a dev server over http need it: local Expo runs (no API URL set, so the
// app finds the PC running Expo) and the eas "apk" profile that points at a LAN IP. Builds that
// talk to https servers (public, store, staging) get cleartext switched off, so a wrong or
// downgraded http:// URL cannot silently send tokens, OTPs and locations unencrypted.
// Store builds must use https for both the API and Reverb, or the build fails here.

function isHttp(url) {
  return /^http:\/\//i.test(url);
}

/** Throws when a store build would talk to the server over plain HTTP. */
function assertStoreUsesHttps(env) {
  const store = env.EAS_BUILD_PROFILE === 'store' || env.EXPO_PUBLIC_DISTRIBUTION === 'store';
  if (!store) return;
  const apiUrl = env.EXPO_PUBLIC_API_URL || '';
  const scheme = env.EXPO_PUBLIC_REVERB_SCHEME || '';
  if (!/^https:\/\//i.test(apiUrl) || scheme !== 'https') {
    throw new Error(
      'Store builds must use https: set EXPO_PUBLIC_API_URL to an https:// address and EXPO_PUBLIC_REVERB_SCHEME to https.',
    );
  }
}

/** True when the build's API or Reverb connection is plain HTTP (or left to the dev server). */
function cleartextAllowed(env) {
  const apiUrl = env.EXPO_PUBLIC_API_URL || '';
  const scheme = env.EXPO_PUBLIC_REVERB_SCHEME || '';
  // An empty API URL means "use the PC running Expo", which serves plain HTTP.
  return apiUrl === '' || isHttp(apiUrl) || scheme === 'http';
}

/** Sets expo-build-properties android.usesCleartextTraffic from the build's server addresses. */
function withNetworkPolicy(config, env = process.env) {
  assertStoreUsesHttps(env);
  const allowed = cleartextAllowed(env);
  const plugins = (config.plugins ?? []).map((plugin) => {
    const name = Array.isArray(plugin) ? plugin[0] : plugin;
    if (name !== 'expo-build-properties') return plugin;
    const options = Array.isArray(plugin) ? (plugin[1] ?? {}) : {};
    return [name, { ...options, android: { ...options.android, usesCleartextTraffic: allowed } }];
  });
  return { ...config, plugins };
}

module.exports = { withNetworkPolicy, cleartextAllowed, assertStoreUsesHttps };
