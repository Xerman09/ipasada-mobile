import type { PhotoSource } from '@itrike/shared';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Phase 40.1: errand proof photos taken without signal. The camera's file sits in the cache,
 * which the phone may clear at any time, so a photo waiting to be sent is copied into the
 * app's own folder first and deleted once the server has it (or the step is dropped).
 *
 * On the web there is no app folder: the photo stays as it is, in memory while the page runs.
 */
const FOLDER = 'trip-photos';

const native = Platform.OS !== 'web';

/** A copy of the photo that survives the cache being cleared. Falls back to the original. */
export async function keepPhoto(photo: PhotoSource): Promise<PhotoSource> {
  if (!native) return photo;
  try {
    const dir = new Directory(Paths.document, FOLDER);
    dir.create({ intermediates: true, idempotent: true });
    const ext = photo.mimeType === 'image/png' ? 'png' : 'jpg';
    const copy = new File(dir, `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}.${ext}`);
    await new File(photo.uri).copy(copy);
    return { uri: copy.uri, name: photo.name, mimeType: photo.mimeType };
  } catch {
    return photo;
  }
}

/** False when a saved photo is gone (deleted, or the phone cleared it). */
export function photoExists(photo: PhotoSource): boolean {
  if (!native || !photo.uri.startsWith('file:')) return true;
  try {
    return new File(photo.uri).exists;
  } catch {
    return true; // can't tell: let the upload decide
  }
}

/** Deletes a copy made by keepPhoto. Leaves any other file alone. */
export function dropPhoto(photo: PhotoSource | undefined): void {
  if (!native || !photo || !photo.uri.includes(`/${FOLDER}/`)) return;
  try {
    const file = new File(photo.uri);
    if (file.exists) file.delete();
  } catch {
    // Already gone, or the folder is locked: nothing to do.
  }
}
