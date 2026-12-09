/// <reference types="jest" />
import { configureITrike, isStaging, type ITrikeConfig } from '../config';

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
