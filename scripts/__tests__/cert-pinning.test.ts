// VULN-021: which builds pin the server's CA, and what native config they get.
const { pinPlan, networkSecurityXml, withPinnedDomains, PIN_EXPIRATION } = require('../cert-pinning');

const PROD = {
  EXPO_PUBLIC_API_URL: 'https://app-ipasada.usintellix.com/api/v1',
  EXPO_PUBLIC_REVERB_HOST: 'app-ipasada.usintellix.com',
  EXPO_PUBLIC_REVERB_SCHEME: 'https',
};
const NOW = new Date('2026-12-19T00:00:00Z');

describe('pinPlan', () => {
  it('pins the production host with several CA keys from two authorities', () => {
    const plan = pinPlan({ ...PROD, EAS_BUILD_PROFILE: 'store' }, NOW);
    expect(plan.hosts).toEqual(['app-ipasada.usintellix.com']);
    expect(plan.pins.length).toBeGreaterThanOrEqual(2);
    expect(plan.pins).toContain('fk6IOKit1ild5647BH06ujSIq5XbCgqlbYl6ANhhi88='); // ISRG Root YR
    expect(plan.pins).toContain('Douxi77vs4G+Ib/BogbTFymEYq0QSFXwSgVCaZcI09Q='); // Sectigo R46
    for (const pin of plan.pins) expect(Buffer.from(pin, 'base64')).toHaveLength(32);
  });

  it('pins nothing for dev and LAN builds that use plain HTTP', () => {
    expect(pinPlan({}, NOW)).toBeNull();
    expect(
      pinPlan({ EXPO_PUBLIC_API_URL: 'http://192.168.10.170:8001/api/v1', EXPO_PUBLIC_REVERB_HOST: '192.168.10.170', EXPO_PUBLIC_REVERB_SCHEME: 'http' }, NOW),
    ).toBeNull();
  });

  it('never pins a host whose CA it does not know, and a store build refuses to ship it unpinned', () => {
    const other = { EXPO_PUBLIC_API_URL: 'https://staging.example.com/api/v1', EXPO_PUBLIC_REVERB_HOST: 'staging.example.com', EXPO_PUBLIC_REVERB_SCHEME: 'https' };
    expect(pinPlan(other, NOW)).toBeNull();
    expect(() => pinPlan({ ...other, EAS_BUILD_PROFILE: 'store' }, NOW)).toThrow(/must pin every server/);
  });

  it('makes a store build fail once the Android pin expiry date has passed', () => {
    const after = new Date(`${PIN_EXPIRATION}T00:00:01Z`);
    expect(() => pinPlan({ ...PROD, EAS_BUILD_PROFILE: 'store' }, after)).toThrow(/has passed/);
    expect(new Date(`${PIN_EXPIRATION}T00:00:00Z`).getTime()).toBeGreaterThan(Date.now());
  });
});

describe('native config', () => {
  const plan = pinPlan(PROD, NOW);

  it('writes an Android pin-set for the host only, with an expiry and cleartext off', () => {
    const xml = networkSecurityXml(plan);
    expect(xml).toContain('<domain includeSubdomains="false">app-ipasada.usintellix.com</domain>');
    expect(xml).toContain(`<pin-set expiration="${PIN_EXPIRATION}">`);
    expect(xml).toContain('<pin digest="SHA-256">C5+lpZ7tcVwmwQIMcRtPbsQtWLABXhQzejna0wHFr8M=</pin>');
    expect(xml).toContain('<base-config cleartextTrafficPermitted="false" />');
    expect(xml.match(/<pin digest/g)).toHaveLength(plan.pins.length);
  });

  it('adds iOS NSPinnedCAIdentities and keeps existing ATS settings', () => {
    const plist = withPinnedDomains({ NSAppTransportSecurity: { NSAllowsArbitraryLoads: false }, Other: 1 }, plan);
    expect(plist.Other).toBe(1);
    expect(plist.NSAppTransportSecurity.NSAllowsArbitraryLoads).toBe(false);
    const host = plist.NSAppTransportSecurity.NSPinnedDomains['app-ipasada.usintellix.com'];
    expect(host.NSIncludesSubdomains).toBe(false);
    expect(host.NSPinnedCAIdentities).toContainEqual({ 'SPKI-SHA256-BASE64': 'fk6IOKit1ild5647BH06ujSIq5XbCgqlbYl6ANhhi88=' });
  });
});
