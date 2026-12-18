import type { UpdateChannel, VersionCheck } from '../api';

/**
 * Where the popup sends people: the server's download_url, or for a server older than Phase 41.5
 * the APK link, but only in an APK build. A store build with no store page gets no popup.
 */
export function updateLink(latest: VersionCheck['latest'], channel: UpdateChannel): string | null {
  if (!latest) return null;
  return latest.download_url ?? (channel === 'apk' ? latest.apk_download_url : null);
}
