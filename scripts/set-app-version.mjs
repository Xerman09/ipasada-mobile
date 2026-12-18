#!/usr/bin/env node
// Task 9.7: stamps a git tag's version into an app's app.json before a build.
// v1.2.3 => expo.version "1.2.3", android.versionCode 10203 and ios.buildNumber "10203"
// (MAJOR*10000 + MINOR*100 + PATCH), the same rule the backend uses (AppReleaseService::parseTag),
// so the version check lines up on Android and iOS (Phase 41.2).
// Usage: node scripts/set-app-version.mjs <app dir> <tag>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [appDir, tag] = process.argv.slice(2);
const m = /^v?(\d{1,3})\.(\d{1,2})\.(\d{1,2})$/.exec(tag ?? '');
if (!appDir || !m) {
  console.error('Usage: set-app-version.mjs <app dir> <tag like v1.2.3>, each part 0-99 (the first up to 999).');
  process.exit(1);
}

const [major, minor, patch] = m.slice(1).map(Number);
const versionName = `${major}.${minor}.${patch}`;
const versionCode = major * 10000 + minor * 100 + patch;

const file = join(appDir, 'app.json');
const config = JSON.parse(readFileSync(file, 'utf8'));
config.expo.version = versionName;
config.expo.android = { ...config.expo.android, versionCode };
config.expo.ios = { ...config.expo.ios, buildNumber: String(versionCode) };
writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);

console.log(`${file}: version ${versionName}, versionCode and buildNumber ${versionCode}`);
