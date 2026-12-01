// Vibe match data: the member's own profile, the people they can meet, likes and suggestions.
import { blankPreferences, fitsPreferences, keysFromChart, scoreBetween } from '@/shared/web/src/lib/meet.js';

import { api } from './api';
import { forget, remember, useRemembered } from './cache';
import type { Photo } from './photos';
import { sendPush } from './push';
import { supabase } from './supabase';
import { useSystem } from './system';

/** The signed-in (or helped) person's Vibe match profile and photos. `profile` is null until they save one. */
export function useMeetProfile(userId: string | null) {
  return useRemembered<{ profile: any | null; photos: Photo[] }>(userId ? `meet:${userId}` : null, async () => {
    const [profile, photos] = await Promise.all([
      supabase.from('meet_profiles').select('*').eq('user_id', userId!).maybeSingle(),
      supabase.from('meet_photos').select('id, path, position, status').eq('user_id', userId!).order('position'),
    ]);
    if (profile.error || photos.error) throw new Error('Your profile could not be loaded. Refresh the page to try again.');
    return { profile: profile.data, photos: (photos.data ?? []) as Photo[] };
  }, { maxAge: 60 * 1000 });
}

/** Work out the signed-in person's match keys from their own chart and save them, once per visit. */
export function saveOwnKeys(userId: string, selfId: string): Promise<any> {
  return remember(`meetKeys:${userId}`, async () => {
    const { chart } = await remember<any>(`chart:${selfId}`, () => api('/api/chart', { method: 'POST', auth: true, body: { birthProfileId: selfId } }), { maxAge: 7 * 24 * 3600 * 1000 });
    const keys = keysFromChart(chart);
    const { error } = await supabase.from('meet_keys').upsert({ user_id: userId, ...keys }, { onConflict: 'user_id' });
    if (error) throw new Error('keys');
    return keys;
  }, { maxAge: 12 * 3600 * 1000 });
}
/** The saved match keys of the person a helper is acting for. A helper cannot work them out: they never see birth details. */
async function theirKeys(userId: string) {
  const { data, error } = await supabase.from('meet_keys').select('moon_pada, mars_rashi, mars_house, lagna_rashi, time_known, sun_sign, moon_sign, venus_sign, mars_sign, rising_sign').eq('user_id', userId).maybeSingle();
  if (error || !data) throw new Error('Their chart is not ready yet. Ask them to open vibesettinz once.');
  return data;
}

/**
 * Everyone the person can meet, each with their match and how they fit the person's preferences, best
 * match first. Null while loading. `acting` is true when a family helper is looking on the person's behalf.
 */
export function useDiscover(userId: string, me: any | null, selfId: string | null, acting = false) {
  const [system] = useSystem();
  return useRemembered<any[]>(me ? `discover:${userId}:${system}` : null, async () => {
    const [keys, people, prefs] = await Promise.all([
      acting ? theirKeys(userId) : saveOwnKeys(userId, selfId!),
      supabase.rpc('discover_people', acting ? { p_as: userId } : {}),
      supabase.from('meet_preferences').select('*').eq('user_id', userId).maybeSingle(),
    ]);
    if (people.error || !keys) throw new Error('People could not be loaded. Refresh the page to try again.');
    const mine = { user_id: userId, gender: me.gender, keys };
    const wants = { ...blankPreferences(), ...(prefs.data ?? {}) };
    return ((people.data ?? []) as any[]).map((person) => {
      const match = scoreBetween(mine, person, system);
      return { ...person, match, fit: fitsPreferences(person, wants, match) };
    }).sort((a, b) => Number(b.fit.fits) - Number(a.fit.fits) || b.match.total - a.match.total);
  }, { maxAge: 30 * 1000 });
}

/** Record a like or a pass. Returns true when it was a like and they had already liked you. */
export async function decide(userId: string, person: any, kind: 'like' | 'pass') {
  const { error } = await supabase.from('meet_likes').upsert({ liker: userId, liked: person.user_id, kind }, { onConflict: 'liker,liked' });
  if (error) throw new Error('like');
  const matched = kind === 'like' && Boolean(person.liked_me);
  if (matched) { sendPush('match', person.user_id); sendPush('match', userId); }
  return matched;
}
/** A helper suggests someone to the person they help, or takes the suggestion back. */
export async function setSuggestion(helperId: string, personId: string, suggestedId: string, on: boolean) {
  const table = supabase.from('family_suggestions');
  const { error } = on
    ? await table.upsert({ person: personId, suggested: suggestedId, helper: helperId }, { onConflict: 'person,suggested', ignoreDuplicates: true })
    : await table.delete().eq('person', personId).eq('suggested', suggestedId);
  if (error) throw new Error('suggest');
  if (on) sendPush('family_suggested', personId);
}
export const forgetDiscover = (userId: string) => forget(`discover:${userId}`);
