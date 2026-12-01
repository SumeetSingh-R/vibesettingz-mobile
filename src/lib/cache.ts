// What the app has already loaded, kept while it is open so a screen shows at once the second time.
// The same idea as the website's cache, held in memory only: nothing personal is written to the phone.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

type Entry = { at: number; value: any };
type MaxAge<T> = number | ((value: T) => number);
const memory = new Map<string, Entry>();
const inFlight = new Map<string, Promise<any>>();
// Screens stay open underneath one another, so each is told when something it shows has been forgotten.
const watchers = new Set<{ key: string; reload: () => void }>();

/** Forget every key that starts with one of the given beginnings, e.g. forget('chart:abc', 'profiles'). */
export function forget(...beginnings: string[]) {
  for (const k of [...memory.keys()]) if (beginnings.some((b) => k.startsWith(b))) memory.delete(k);
  for (const w of [...watchers]) if (beginnings.some((b) => w.key.startsWith(b))) w.reload();
}
/** Remembered data belongs to one person: wiped when they sign out or someone else signs in. */
export function clearCache() { memory.clear(); inFlight.clear(); }

const fresh = <T,>(entry: Entry | undefined, maxAge: MaxAge<T>) => Boolean(entry) && Date.now() - entry!.at < (typeof maxAge === 'function' ? maxAge(entry!.value) : maxAge);
function loadShared<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!inFlight.has(key)) {
    inFlight.set(key, Promise.resolve().then(load).then((value) => { memory.set(key, { at: Date.now(), value }); return value; }).finally(() => inFlight.delete(key)));
  }
  return inFlight.get(key)!;
}

/** Get a value outside a screen: the remembered one if it is fresh enough, otherwise load it and remember it. */
export async function remember<T>(key: string, load: () => Promise<T>, { maxAge = 5 * 60 * 1000 }: { maxAge?: MaxAge<T> } = {}): Promise<T> {
  const entry = memory.get(key);
  if (fresh(entry, maxAge)) return entry!.value;
  return loadShared(key, load);
}
/** Put a value in by hand, after saving it. Screens showing it pick it up when they next come into view. */
export function store(key: string, value: unknown) { memory.set(key, { at: Date.now(), value }); }

export type Remembered<T> = { data: T | null; error: string | null; loading: boolean; refresh: () => void; set: (next: T | ((current: T | null) => T)) => void };

/**
 * Data for a screen. Shows what is remembered straight away and reloads it in the background when it
 * is older than `maxAge` (milliseconds, or a function of the value). A null key switches it off.
 */
export function useRemembered<T = any>(key: string | null, load: () => Promise<T>, { maxAge = 5 * 60 * 1000 }: { maxAge?: MaxAge<T> } = {}): Remembered<T> {
  const loadRef = useRef(load); loadRef.current = load;
  const ageRef = useRef(maxAge); ageRef.current = maxAge;
  const seen = () => (key ? memory.get(key)?.value ?? null : null);
  const [state, setState] = useState<{ key: string | null; data: T | null; error: string | null }>(() => ({ key, data: seen(), error: null }));
  const current = state.key === key ? state : { key, data: seen() as T | null, error: null };
  if (current !== state) setState(current);

  const run = useCallback((force: boolean) => {
    if (!key) return () => {};
    const entry = memory.get(key);
    if (!force && fresh(entry, ageRef.current)) {
      // Loaded while this screen was in the background: show it now.
      setState((s) => (s.key === key && s.data === entry!.value ? s : { key, data: entry!.value, error: null }));
      return () => {};
    }
    let live = true;
    loadShared(key, () => loadRef.current())
      .then((value) => { if (live) setState({ key, data: value, error: null }); })
      // If an older answer is on screen, a failed refresh is not worth an error message.
      .catch((e: Error) => { if (live && !entry) setState({ key, data: null, error: e?.message ?? 'Could not load. Try again.' }); });
    return () => { live = false; };
  }, [key]);
  // Checked again every time the screen comes back into view, and at once when its data is forgotten.
  useFocusEffect(useCallback(() => run(false), [run]));
  useEffect(() => {
    if (!key) return undefined;
    const watcher = { key, reload: () => { run(true); } };
    watchers.add(watcher);
    return () => { watchers.delete(watcher); };
  }, [key, run]);

  const refresh = useCallback(() => { run(true); }, [run]);
  const set = useCallback((next: T | ((current: T | null) => T)) => {
    setState((s) => {
      const value = typeof next === 'function' ? (next as (c: T | null) => T)(s.key === key ? s.data : null) : next;
      if (key) memory.set(key, { at: Date.now(), value });
      return { key, data: value, error: null };
    });
  }, [key]);
  return { data: current.data, error: current.error, loading: Boolean(key) && current.data === null && !current.error, refresh, set };
}
