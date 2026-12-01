// What is waiting for the signed-in person: unread messages, notifications, who is online, and live events.
import { usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useAuth } from './auth';
import { supabase } from './supabase';

type Note = { id: string; kind: string; actor_id: string | null; actor_name: string | null; read: boolean; created_at: string };
type Data = { unread_messages: number; notifications: Note[]; review: { photos?: number; reports?: number } | null; online: string[] };
export type LiveEvent = { type: 'message' | 'read'; row: any } | { type: 'connected' };
type Inbox = { unread: number; fresh: number; unseen: number; notifications: Note[]; review: Data['review']; online: Set<string>; live: boolean; refresh: (force?: boolean) => void; markRead: () => void; listen: (fn: (event: LiveEvent) => void) => () => void };

const EMPTY: Data = { unread_messages: 0, notifications: [], review: null, online: [] };
const InboxContext = createContext<Inbox>({ unread: 0, fresh: 0, unseen: 0, notifications: [], review: null, online: new Set(), live: false, refresh() {}, markRead() {}, listen() { return () => {}; } });
const EVERY = 60 * 1000; // how often to ask while the app is open
const AT_MOST = 10 * 1000; // moving between screens asks again, but not more often than this
const SETTLE = 800; // several live events close together make one check, not one each

export function InboxProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [data, setData] = useState<Data>(EMPTY);
  const [cleared, setCleared] = useState(false);
  const [live, setLive] = useState(false);
  const last = useRef(0);
  const listeners = useRef(new Set<(event: LiveEvent) => void>());
  const soon = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  const refresh = useCallback(async (force = false) => {
    if (!userId || AppState.currentState !== 'active') return;
    if (!force && Date.now() - last.current < AT_MOST) return;
    last.current = Date.now();
    const { data: next, error } = await supabase.rpc('meet_inbox');
    if (error || !next) return; // badges are a convenience: a failed check just leaves them as they were
    setData({ ...EMPTY, ...(next as Partial<Data>) });
    setCleared(false);
  }, [userId]);

  useEffect(() => {
    setData(EMPTY);
    last.current = 0;
    if (!userId) return undefined;
    refresh(true);
    const timer = setInterval(() => refresh(true), EVERY);
    const wake = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => { clearInterval(timer); wake.remove(); };
  }, [userId, refresh]);
  useEffect(() => { refresh(); }, [pathname, refresh]);

  useEffect(() => {
    if (!userId) return undefined;
    const tell = (event: LiveEvent) => listeners.current.forEach((fn) => fn(event));
    const check = () => { if (soon.current) clearTimeout(soon.current); soon.current = setTimeout(() => refresh(true), SETTLE); };
    const messages = { schema: 'public', table: 'meet_messages' };
    const notes = { schema: 'public', table: 'meet_notifications', filter: `user_id=eq.${userId}` };
    const channel = supabase.channel(`inbox:${userId}`)
      .on('postgres_changes', { event: 'INSERT', ...messages, filter: `recipient=eq.${userId}` }, (p) => { tell({ type: 'message', row: p.new }); check(); })
      .on('postgres_changes', { event: 'UPDATE', ...messages, filter: `sender=eq.${userId}` }, (p) => tell({ type: 'read', row: p.new }))
      .on('postgres_changes', { event: 'INSERT', ...notes }, check)
      .on('postgres_changes', { event: 'UPDATE', ...notes }, check)
      .subscribe((status) => {
        const on = status === 'SUBSCRIBED';
        setLive(on);
        if (on) { tell({ type: 'connected' }); check(); } // anything missed while offline is picked up now
      });
    return () => { if (soon.current) clearTimeout(soon.current); setLive(false); supabase.removeChannel(channel); };
  }, [userId, refresh]);

  /** Hear live events. Returns a function that stops listening. */
  const listen = useCallback((fn: (event: LiveEvent) => void) => { listeners.current.add(fn); return () => { listeners.current.delete(fn); }; }, []);
  const markRead = useCallback(async () => {
    setCleared(true); // the badge clears at once; the list keeps its "New" marks until the next check
    await supabase.rpc('meet_notifications_read');
  }, []);

  const value = useMemo<Inbox>(() => {
    const waiting = (data.review?.photos ?? 0) + (data.review?.reports ?? 0);
    const unseen = cleared ? 0 : data.notifications.filter((n) => !n.read).length;
    return { unread: Number(data.unread_messages) || 0, fresh: unseen + waiting, unseen, notifications: data.notifications, review: data.review, online: new Set(data.online ?? []), live, refresh, markRead, listen };
  }, [data, cleared, live, refresh, markRead, listen]);
  return <InboxContext.Provider value={value}>{children}</InboxContext.Provider>;
}
export const useInbox = () => useContext(InboxContext);
