// Push must switch on only with the right Firebase file, and a build without one must still work.
const fs = require('fs');
const os = require('os');
const path = require('path');

const { withPush } = require('../push-config');

const base = { name: 'x', android: { package: 'ph.itrike.customer' }, extra: { eas: { projectId: 'p' } }, plugins: ['expo-router'] };
const services = (packageName: string) => JSON.stringify({ client: [{ client_info: { android_client_info: { package_name: packageName } } }] });

describe('push config', () => {
  let appDir: string;
  const run = (env: Record<string, string> = {}) => withPush(base, { appDir, color: '#047857', env });

  beforeEach(() => {
    appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'push-config-'));
  });
  afterEach(() => fs.rmSync(appDir, { recursive: true, force: true }));

  it('leaves push off without a Firebase file and keeps the other settings', () => {
    const config = run();
    expect(config.extra).toEqual({ eas: { projectId: 'p' }, push: false });
    expect(config.android.googleServicesFile).toBeUndefined();
    expect(config.plugins).toEqual(['expo-router']);
  });

  it('turns push on with the file in the app folder', () => {
    const file = path.join(appDir, 'google-services.json');
    fs.writeFileSync(file, services('ph.itrike.customer'));
    const config = run();
    expect(config.extra.push).toBe(true);
    expect(config.android.googleServicesFile).toBe(file);
    expect(config.plugins[1][0]).toBe('expo-notifications');
    expect(config.plugins[1][1].enableRemoteNotifications).toBe(false);
  });

  it('only warns on a PC when the named file is not there yet', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(run({ GOOGLE_SERVICES_FILE: path.join(appDir, 'later.json') }).extra.push).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Push notifications are off'));
    warn.mockRestore();
  });

  it('stops the build on a missing, wrong or broken file', () => {
    const file = path.join(appDir, 'other.json');
    expect(() => run({ GOOGLE_SERVICES_FILE: file, CI: '1' })).toThrow('does not exist');
    expect(() => run({ GOOGLE_SERVICES_FILE: file, EAS_BUILD: 'true' })).toThrow('does not exist');
    fs.writeFileSync(file, services('ph.itrike.customer.staging'));
    expect(() => run({ GOOGLE_SERVICES_FILE: file })).toThrow('not ph.itrike.customer.');
    fs.writeFileSync(file, '{}');
    expect(() => run({ GOOGLE_SERVICES_FILE: file })).toThrow('not a google-services.json');
  });
});
