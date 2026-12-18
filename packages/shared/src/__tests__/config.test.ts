/// <reference types="jest" />
import { configureITrike, isStaging, isStoreBuild, type ITrikeConfig } from '../config';

const base: ITrikeConfig = {
  app: 'customer',
  allowedRole: 'PASSENGER',
  apiUrl: 'https://staging.portal.example.ph/api/v1',
  reverb: { key: '', host: 'localhost', port: 8080, scheme: 'http' },
};

describe('isStaging', () => {
  it('is true only for staging builds', () => {
    configureITrike({ ...base, variant: 'staging' });
    expect(isStaging()).toBe(true);

    configureITrike({ ...base, variant: 'production' });
    expect(isStaging()).toBe(false);

    configureITrike(base);
    expect(isStaging()).toBe(false);
  });
});

describe('isStoreBuild', () => {
  it('is true only for Google Play and App Store builds', () => {
    configureITrike({ ...base, distribution: 'store' });
    expect(isStoreBuild()).toBe(true);

    configureITrike({ ...base, distribution: 'apk' });
    expect(isStoreBuild()).toBe(false);

    configureITrike(base);
    expect(isStoreBuild()).toBe(false);
  });
});
