import * as Application from 'expo-application';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { type AppName, appUpdateApi, type UpdateChannel, type VersionCheck } from '../api';
import { isStoreBuild } from '../config';
import { updateLink } from './updateLink';

/** Resuming the app checks again, but not more often than this (a forced update always rechecks). */
const RECHECK_MS = 5 * 60 * 1000;

/**
 * The installed build's version code (Task 9.7). In a real build this is
 * Application.nativeBuildVersion, which the build sets from the git tag (v1.2.3 => 10203):
 * android.versionCode on Android, ios.buildNumber (CFBundleVersion) on iOS (Phase 41.2).
 * In Expo Go and the web preview there is no build, so development builds use app.json's
 * android.versionCode, or its "version" by the same rule: that lets the popup be tried
 * without installing anything.
 */
export function installedVersionCode(): number | null {
  const isStoreClient = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  if ((Platform.OS === 'android' || Platform.OS === 'ios') && !isStoreClient) {
    const code = Number.parseInt(Application.nativeBuildVersion ?? '', 10);
    return Number.isFinite(code) ? code : null;
  }
  if (__DEV__ && (Platform.OS === 'web' || isStoreClient)) {
    // The web preview's config leaves out the android section, so fall back to "version".
    return Constants.expoConfig?.android?.versionCode ?? versionCodeOf(Constants.expoConfig?.version);
  }
  return null;
}

/**
 * Phase 41.5: where this build updates from. iOS always updates from the App Store; on Android
 * the build says whether it came from Google Play or an APK download.
 */
export function updateChannel(): UpdateChannel {
  if (Platform.OS === 'ios') return 'app_store';
  return Platform.OS === 'android' && isStoreBuild() ? 'play' : 'apk';
}

/** "1.2.3" => 10203, the same rule as the release tags (scripts/set-app-version.mjs). */
function versionCodeOf(version: string | undefined): number | null {
  const m = /^(\d{1,3})\.(\d{1,2})\.(\d{1,2})$/.exec(version ?? '');
  return m ? Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]) : null;
}

/**
 * Asks the server whether a newer version is out for this build's channel, on launch and whenever the app comes back to
 * the foreground. An optional update can be put off until the next launch; a forced one
 * cannot. A failed check (no signal) is ignored and tried again on the next resume.
 */
export function useAppUpdateCheck(app: AppName) {
  const [check, setCheck] = useState<VersionCheck | null>(null);
  const [dismissedCode, setDismissedCode] = useState<number | null>(null);
  const lastCheck = useRef(0);
  const forced = useRef(false);

  const run = useCallback(async () => {
    const code = installedVersionCode();
    if (code === null) return;
    if (!forced.current && Date.now() - lastCheck.current < RECHECK_MS) return;
    lastCheck.current = Date.now();
    try {
      const result = await appUpdateApi.versionCheck(app, code, updateChannel());
      forced.current = result.update_available && result.force_update;
      setCheck(result);
    } catch {
      lastCheck.current = 0; // offline or server down: try again on the next resume
    }
  }, [app]);

  useEffect(() => {
    void run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void run();
    });
    return () => sub.remove();
  }, [run]);

  const channel = updateChannel();
  const url = updateLink(check?.latest ?? null, channel);
  const latest = check?.update_available && url ? check.latest : null;
  const force = !!latest && !!check?.force_update;
  const visible = !!latest && (force || dismissedCode !== latest.version_code);

  return {
    visible,
    force,
    latest,
    /** Where "Download update" goes: the APK, or the store page. */
    url,
    channel,
    installedCode: check?.installed_version_code ?? null,
    /** Hides an optional update until the next launch. Does nothing for a forced one. */
    dismiss: () => {
      if (!force && latest) setDismissedCode(latest.version_code);
    },
  };
}
