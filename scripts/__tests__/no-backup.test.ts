// VULN-023: the apps' local data (sessions, trip queue, offline photos, map tiles) must stay out
// of Google Drive backups and phone-to-phone transfers.
const { withNoBackup, applyNoBackup, BACKUP_RULES_XML, EXTRACTION_RULES_XML, DOMAINS } = require('../no-backup');

const customerConfig = require('../../apps/customer/app.config.js');
const riderConfig = require('../../apps/rider/app.config.js');

function manifestApp() {
  return { manifest: { application: [{ $: { 'android:name': '.MainApplication' } }] } };
}

describe('no-backup plugin', () => {
  it('turns off Android auto backup', () => {
    const config = withNoBackup({ name: 'x', slug: 'x', android: { package: 'ph.itrike.test' } });
    expect(config.android.allowBackup).toBe(false);
    expect(config.android.package).toBe('ph.itrike.test');
  });

  it('points the manifest at rules that exclude every data domain', () => {
    const app = applyNoBackup(manifestApp()).manifest.application[0].$;
    expect(app['android:allowBackup']).toBe('false');
    expect(app['android:fullBackupContent']).toBe('@xml/itrike_backup_rules');
    expect(app['android:dataExtractionRules']).toBe('@xml/itrike_data_extraction_rules');
  });

  it('excludes all domains from cloud backup and device transfer (Android 12+ ignores allowBackup for transfers)', () => {
    for (const domain of DOMAINS) {
      expect(BACKUP_RULES_XML).toContain(`<exclude domain="${domain}" path="."/>`);
    }
    const cloud = EXTRACTION_RULES_XML.split('<cloud-backup>')[1].split('</cloud-backup>')[0];
    const transfer = EXTRACTION_RULES_XML.split('<device-transfer>')[1].split('</device-transfer>')[0];
    for (const section of [cloud, transfer]) {
      for (const domain of ['root', 'file', 'database', 'sharedpref', 'external']) {
        expect(section).toContain(`<exclude domain="${domain}" path="."/>`);
      }
    }
  });
});

describe.each([
  ['customer', customerConfig],
  ['rider', riderConfig],
])('%s app config', (_name, appConfig) => {
  it('builds with backups off', () => {
    const config = appConfig({ config: { name: 'x', slug: 'x', android: { package: 'ph.itrike.test' } } });
    expect(config.android.allowBackup).toBe(false);
  });
});
