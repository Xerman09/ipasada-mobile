#!/usr/bin/env node
// Phase 31.3: turns an app's app.json into its staging build before an APK build:
//   name "iPasada" => "iPasada Staging", package ph.itrike.customer => ph.itrike.customer.staging,
//   scheme itrike => itrike-staging.
// The other package name lets the staging app sit next to the real one on a phone, and the name
// shows under its icon. Build it with EXPO_PUBLIC_APP_VARIANT=staging for the in-app ribbon.
// Usage: node scripts/set-app-variant.mjs <app dir> staging
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [appDir, variant] = process.argv.slice(2);
if (!appDir || variant !== 'staging') {
  console.error('Usage: set-app-variant.mjs <app dir> staging');
  process.exit(1);
}

const file = join(appDir, 'app.json');
const config = JSON.parse(readFileSync(file, 'utf8'));
const expo = config.expo;
if (expo.android?.package?.endsWith('.staging')) {
  console.log(`${file}: already the staging build`);
  process.exit(0);
}

expo.name = `${expo.name} Staging`;
if (expo.scheme) expo.scheme = `${expo.scheme}-staging`;
if (expo.android?.package) expo.android.package = `${expo.android.package}.staging`;
if (expo.ios?.bundleIdentifier) expo.ios.bundleIdentifier = `${expo.ios.bundleIdentifier}.staging`;
writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);

console.log(`${file}: "${expo.name}", ${expo.android?.package}`);
