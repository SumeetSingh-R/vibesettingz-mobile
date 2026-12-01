// Members' photos: picked from the phone, made smaller, stored privately, shown through short-lived links.
import * as Crypto from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { supabase } from './supabase';

const BUCKET = 'meet-photos';
const LONGEST_SIDE = 1600;
export type Photo = { id: string; path: string; position: number; status?: string };
export type Picked = { uri: string; width: number; height: number };

/** Let the person choose up to `limit` pictures from their phone. An empty list means they chose none. */
export async function pickPhotos(limit: number): Promise<Picked[]> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: limit > 1, selectionLimit: limit, quality: 1 });
  return result.canceled ? [] : result.assets.slice(0, limit).map((a) => ({ uri: a.uri, width: a.width, height: a.height }));
}

/** Turn any picked image into a JPEG no larger than 1600px on its longest side. Returns where the new file is. */
async function shrink(photo: Picked): Promise<string> {
  const context = ImageManipulator.manipulate(photo.uri);
  if (Math.max(photo.width, photo.height) > LONGEST_SIDE) context.resize(photo.width >= photo.height ? { width: LONGEST_SIDE } : { height: LONGEST_SIDE });
  const image = await context.renderAsync();
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.86 })).uri;
}

/** Add a photo for the signed-in person at a position. Returns the saved row. */
export async function addPhoto(userId: string, photo: Picked, position: number): Promise<Photo> {
  const file = await fetch(await shrink(photo));
  const body = Platform.OS === 'web' ? await file.blob() : await file.arrayBuffer();
  const path = `${userId}/${Crypto.randomUUID()}.jpg`;
  const up = await supabase.storage.from(BUCKET).upload(path, body, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (up.error) throw up.error;
  const { data, error } = await supabase.from('meet_photos').insert({ user_id: userId, path, position }).select('id, path, position, status').single();
  if (error) { await supabase.storage.from(BUCKET).remove([path]); throw error; }
  return data as Photo;
}
/** Remove photos: the files first, then their rows. */
export async function removePhotos(photos: Photo[]) {
  if (!photos.length) return;
  await supabase.storage.from(BUCKET).remove(photos.map((p) => p.path));
  const { error } = await supabase.from('meet_photos').delete().in('id', photos.map((p) => p.id));
  if (error) throw error;
}
/** Save a new order: the array index becomes each photo's position. */
export async function reorderPhotos(photos: Photo[]) {
  const { error } = await supabase.rpc('reorder_meet_photos', { p_ids: photos.map((p) => p.id) });
  if (error) throw error;
}
/** Short-lived links for showing photos: { path: url }. */
export async function photoLinks(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
  if (error) throw error;
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl as string]));
}
/** Remove every stored photo file of the signed-in person. Used before their account is deleted. */
export async function removeAllFiles() {
  const { data, error } = await supabase.rpc('account_files', {});
  if (error) throw error;
  const paths = (data ?? []) as string[];
  for (let i = 0; i < paths.length; i += 100) {
    const res = await supabase.storage.from(BUCKET).remove(paths.slice(i, i + 100));
    if (res.error) throw res.error;
  }
}
/**
 * Delete an account with a database function. The database refuses while photo files are left, so on
 * that answer the files are removed and it is asked once more. Any other refusal is thrown.
 */
export async function deleteAccount(fn: string, args: Record<string, unknown>) {
  const first = await supabase.rpc(fn, args);
  if (!first.error) return;
  if (first.error.message !== 'delete:photos') throw new Error(first.error.message);
  await removeAllFiles();
  const second = await supabase.rpc(fn, args);
  if (second.error) throw new Error(second.error.message);
}
