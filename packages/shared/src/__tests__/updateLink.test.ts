/// <reference types="jest" />
import type { VersionCheck } from '../api';
import { updateLink } from '../hooks/updateLink';

const apk = 'https://github.com/example/itrike/releases/download/v1.1.0/itrike-rider-v1.1.0.apk';
const play = 'https://play.google.com/store/apps/details?id=ph.itrike.rider';
const latest = (extra: Partial<NonNullable<VersionCheck['latest']>>): VersionCheck['latest'] => ({
  version_name: '1.1.0', version_code: 10100, apk_download_url: null, release_notes: null, published_at: null, ...extra,
});

describe('updateLink (Phase 41.5)', () => {
  it('opens the store page in store builds', () => {
    expect(updateLink(latest({ download_url: play }), 'play')).toBe(play);
  });

  it('keeps APK builds working with a server that predates store releases', () => {
    expect(updateLink(latest({ apk_download_url: apk }), 'apk')).toBe(apk);
    expect(updateLink(latest({ apk_download_url: apk, download_url: apk }), 'apk')).toBe(apk);
  });

  it('never sends a store build to an APK', () => {
    expect(updateLink(latest({ apk_download_url: apk }), 'play')).toBeNull();
    expect(updateLink(latest({ apk_download_url: apk, download_url: null }), 'app_store')).toBeNull();
    expect(updateLink(null, 'apk')).toBeNull();
  });
});
