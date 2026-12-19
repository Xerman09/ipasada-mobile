// VULN-023: keeps the apps' local data out of Android backups.
// Expo leaves android:allowBackup on by default, so Android would copy the app's private files
// (MMKV store with the rider's trip queue, AsyncStorage, offline trip photos, cached map tiles) to
// the owner's Google Drive and to a new phone. This plugin switches auto backup off and, because
// Android 12+ still allows phone-to-phone transfers when allowBackup is false, also adds backup and
// data-extraction rules that exclude every data domain. Sessions live in SecureStore (Keystore-bound,
// never restorable anyway), so after a reinstall or a new phone the user simply signs in again.

const BACKUP_RULES = '@xml/itrike_backup_rules';
const EXTRACTION_RULES = '@xml/itrike_data_extraction_rules';

// Every domain Android backup knows; "device_*" are the device-protected (direct boot) copies.
const DOMAINS = ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file', 'device_database', 'device_sharedpref'];

const excludes = (domains, indent) => domains.map((d) => `${indent}<exclude domain="${d}" path="."/>`).join('\n');

// Android 11 and older (android:fullBackupContent).
const BACKUP_RULES_XML = `<?xml version="1.0" encoding="utf-8"?>
<!-- VULN-023: nothing from this app goes into Android backups. -->
<full-backup-content>
${excludes(DOMAINS, '  ')}
</full-backup-content>
`;

// Android 12+ (android:dataExtractionRules): cloud backup and device-to-device transfer.
// device-transfer only accepts the non-device domains.
const EXTRACTION_DOMAINS = ['root', 'file', 'database', 'sharedpref', 'external'];
const EXTRACTION_RULES_XML = `<?xml version="1.0" encoding="utf-8"?>
<!-- VULN-023: nothing from this app goes to Google Drive or to a new phone. -->
<data-extraction-rules>
  <cloud-backup>
${excludes(DOMAINS, '    ')}
  </cloud-backup>
  <device-transfer>
${excludes(EXTRACTION_DOMAINS, '    ')}
  </device-transfer>
</data-extraction-rules>
`;

/** Sets the backup attributes on the manifest's <application>. */
function applyNoBackup(androidManifest) {
  const app = androidManifest.manifest.application?.[0];
  if (app) {
    app.$['android:allowBackup'] = 'false';
    app.$['android:fullBackupContent'] = BACKUP_RULES;
    app.$['android:dataExtractionRules'] = EXTRACTION_RULES;
  }
  return androidManifest;
}

/** Expo config plugin: backups off, plus exclude-everything rules for Android 12+ transfers. */
function withNoBackup(config) {
  config = { ...config, android: { ...config.android, allowBackup: false } };
  // Loaded here so the pure parts above can be unit-tested without Expo's build tooling.
  const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
  const fs = require('fs');
  const path = require('path');

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'itrike_backup_rules.xml'), BACKUP_RULES_XML);
      fs.writeFileSync(path.join(dir, 'itrike_data_extraction_rules.xml'), EXTRACTION_RULES_XML);
      return cfg;
    },
  ]);
  config = withAndroidManifest(config, (cfg) => {
    cfg.modResults = applyNoBackup(cfg.modResults);
    return cfg;
  });
  return config;
}

module.exports = { withNoBackup, applyNoBackup, BACKUP_RULES_XML, EXTRACTION_RULES_XML, DOMAINS };
