// Turns push notifications on in a build that has a Firebase file, and leaves them out of one that
// has none. The file (google-services.json, from the Firebase console) is never committed:
//   - on your PC: put it in apps/<app>/google-services.json
//   - on a build server: set GOOGLE_SERVICES_FILE to where it is
// Without it the app builds and works as before, and never asks for the notification permission.
// Setup steps: docs/PUSH_SETUP.md.
const fs = require('fs');
const path = require('path');

/**
 * The Firebase file to build with, or null. A named file that is missing stops a build server
 * (CI, EAS) but not a PC, where `eas build` reads this config before EAS has the file.
 */
function findServicesFile(env, appDir) {
  if (env.GOOGLE_SERVICES_FILE) {
    const named = path.resolve(appDir, env.GOOGLE_SERVICES_FILE);
    if (fs.existsSync(named)) return named;
    const message = `GOOGLE_SERVICES_FILE points to ${named}, which does not exist.`;
    if (env.CI || env.EAS_BUILD) throw new Error(message);
    console.warn(`${message} Push notifications are off in this config.`);
    return null;
  }
  const local = path.join(appDir, 'google-services.json');
  return fs.existsSync(local) ? local : null;
}

/** A file made for another app would build, but no phone could register. */
function assertPackage(file, packageName) {
  let packages;
  try {
    packages = JSON.parse(fs.readFileSync(file, 'utf8')).client.map((c) => c.client_info.android_client_info?.package_name);
  } catch {
    throw new Error(`${file} is not a google-services.json file from the Firebase console.`);
  }
  if (!packages.includes(packageName)) {
    throw new Error(`${file} is for ${packages.join(', ')}, not ${packageName}. Add ${packageName} to the Firebase project and download the file again.`);
  }
}

/** Adds the Firebase file, the notification icon and extra.push, which the app reads (packages/shared/src/push). */
function withPush(config, { appDir, color, env = process.env }) {
  const file = findServicesFile(env, appDir);
  if (!file) return { ...config, extra: { ...config.extra, push: false } };
  assertPackage(file, config.android?.package);
  return {
    ...config,
    android: { ...config.android, googleServicesFile: file },
    extra: { ...config.extra, push: true },
    plugins: [
      ...(config.plugins ?? []),
      // Android only for now: remote off keeps Apple's push capability out of iPhone builds.
      ['expo-notifications', { icon: './assets/notification-icon.png', color, defaultChannel: 'updates', enableRemoteNotifications: false }],
    ],
  };
}

module.exports = { withPush };
