import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Face } from '@/components/face';
import { Report } from '@/components/report';
import { Back, Body, Button, Card, ErrorText, Hint, Input, Loading, Notice, Screen, Strong, Title, type ScrollRef } from '@/components/ui';
import { summaryLines } from '@/components/why';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { Acting, useActor } from '@/lib/acting';
import { forget, useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { useInbox } from '@/lib/inbox';
import { forgetDiscover, saveOwnKeys } from '@/lib/meet-data';
import { useNav } from '@/lib/nav';
import { sendPush } from '@/lib/push';
import { supabase } from '@/lib/supabase';
import { RASHIS, currentLocale } from '@/shared/web/src/lib/format.js';
import { FIRST_MESSAGES, limitText, waitingForReply } from '@/shared/web/src/lib/meet.js';

import { useMatches } from './chats';

const STARTERS = ['What is the best thing you have cooked this month?', 'Lazy Sunday at home, or out with friends?', 'What are you listening to on repeat?'];
const moonSign = (keys: any) => RASHIS[Math.floor(keys.moon_pada / 9)];
type Message = { id: string; sender: string; body: string; created_at: string; read_at: string | null; sent_by?: string | null };
const stamp = (iso: string) => new Date(iso).toLocaleString(currentLocale(), { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' });

/** One conversation with a match: live messages, "typing", "seen", and the ways to leave it. */
export function ChatScreen() {
  const t = useT();
  const nav = useNav();
  const { id } = useLocalSearchParams<{ id: string }>();
  const actor = useActor();
  const { userId, selfId, matches, acting, base } = useMatches();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const typingChannel = useRef<any>(null);
  const typedAt = useRef(0);
  const scroll = useRef<ScrollRef>(null);
  const inbox = useInbox();
  const person = matches?.find((p) => p.user_id === id) ?? null;
  const thread = useRemembered<Message[]>(person ? `thread:${userId}:${id}` : null, async () => {
    const { data, error: err } = await supabase.from('meet_messages').select('id, sender, body, created_at, read_at, sent_by')
      .or(`and(sender.eq.${userId},recipient.eq.${id}),and(sender.eq.${id},recipient.eq.${userId})`).order('created_at').limit(300);
    if (err) throw new Error('This chat could not be loaded. Refresh the page to try again.');
    return (data ?? []) as Message[];
  }, { maxAge: 0 });
  const mine = useRemembered<any>(person && !acting && selfId ? `ownKeys:${userId}` : null, () => saveOwnKeys(userId, selfId!), { maxAge: 12 * 3600 * 1000 });
  const { refresh, set } = thread;
  const loaded = useRef(false);
  loaded.current = Boolean(thread.data);
  const { live, listen } = inbox;
  const count = thread.data?.length ?? 0;
  const unread = (thread.data ?? []).some((m) => m.sender === id && !m.read_at);
  const has = Boolean(person);

  // New messages and "seen" marks arrive live.
  useEffect(() => {
    if (!has || acting) return undefined; // a helper's connection carries their own messages, not the person's
    return listen((event) => {
      if (event.type === 'connected') { refresh(); return; }
      if (!loaded.current) return; // the first load will include it
      const { row } = event;
      if (event.type === 'message' && row.sender === id) {
        setTyping(false);
        set((list) => ((list ?? []).some((m) => m.id === row.id) ? list ?? [] : [...(list ?? []), { id: row.id, sender: row.sender, body: row.body, created_at: row.created_at, read_at: row.read_at, sent_by: row.sent_by ?? null }]));
      } else if (event.type === 'read' && row.recipient === id) {
        set((list) => (list ?? []).map((m) => (m.id === row.id ? { ...m, read_at: row.read_at } : m)));
      }
    });
  }, [has, acting, id, listen, refresh, set]);

  // Only the two people themselves share the "typing" channel.
  const matched = has && !acting;
  useEffect(() => {
    if (!matched) return undefined;
    let clear: ReturnType<typeof setTimeout> | null = null;
    let gone = false;
    const channel = supabase.channel(`chat:${[userId, id].sort().join(':')}`, { config: { private: true, broadcast: { self: false } } })
      .on('broadcast', { event: 'typing' }, ({ payload }: { payload?: { from?: string } }) => {
        if (payload?.from !== id) return;
        setTyping(true);
        if (clear) clearTimeout(clear);
        clear = setTimeout(() => setTyping(false), 4000);
      });
    Promise.resolve(supabase.realtime.setAuth()).catch(() => {}).then(() => { if (!gone) { channel.subscribe(); typingChannel.current = channel; } });
    return () => { gone = true; if (clear) clearTimeout(clear); typingChannel.current = null; setTyping(false); supabase.removeChannel(channel); };
  }, [matched, userId, id]);

  /** Tell the other person, at most every two seconds, that a message is being written. */
  function type(value: string) {
    setDraft(value);
    const channel = typingChannel.current;
    if (!value.trim() || !channel || channel.state !== 'joined' || Date.now() - typedAt.current < 2000) return;
    typedAt.current = Date.now();
    channel.send({ type: 'broadcast', event: 'typing', payload: { from: userId } });
  }
  // A slow check behind the live connection, quicker when there is none.
  useEffect(() => {
    if (!has) return undefined;
    const timer = setInterval(refresh, live && !acting ? 30000 : 6000);
    return () => clearInterval(timer);
  }, [has, refresh, live, acting]);
  useEffect(() => { const timer = setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 60); return () => clearTimeout(timer); }, [count, typing]);
  const refreshInbox = inbox.refresh;
  useEffect(() => { if (unread && !acting) supabase.rpc('meet_mark_read', { p_other: id }).then(() => { forget(`inbox:${userId}`); refreshInbox(true); }); }, [unread, acting, id, userId, refreshInbox]);

  const chats = acting ? `${base}/chats` : '/chats';
  const frame = (children: React.ReactNode, footer?: React.ReactNode) => <Screen scrollRef={scroll} footer={footer}><Back label={t('Chats')} to={chats} /><Acting>{children}</Acting></Screen>;
  if (actor.state !== 'self' && actor.state !== 'on') return frame(null);
  if (acting && !acting.can_chat) return frame(<><Title>{t('Chats')}</Title><Body>{t('{0} has not let family read or reply to chats. Only they can change that.', [acting.name])}</Body><Button label={t('Go to Vibe match')} onPress={() => nav.replace(`${base}/discover`)} /></>);
  if (!matches) return frame(<Loading label={t('Loading…')} />);
  if (!person) return frame(<><Title>{t('This chat is not available')}</Title><Body>{t('You can chat with someone only while you are both matched.')}</Body><Button label={t('Back to chats')} onPress={() => nav.replace(chats)} /></>);

  async function send(text: string) {
    const body = text.trim().slice(0, 1000);
    if (!body || !person) return;
    setError(null);
    const pending: Message = { id: `pending-${Date.now()}`, sender: userId, body, created_at: new Date().toISOString(), read_at: null };
    set((list) => [...(list ?? []), pending]);
    setDraft('');
    const { data, error: err } = await supabase.from('meet_messages').insert({ sender: userId, recipient: id, body }).select('id, sender, body, created_at, read_at, sent_by').single();
    if (err) {
      set((list) => (list ?? []).filter((m) => m.id !== pending.id));
      setDraft(body);
      const limit = limitText(err);
      setError(limit ? t(limit, [person.display_name]) : t('That message could not be sent. You can only chat while you are both matched.'));
      return;
    }
    set((list) => (list ?? []).map((m) => (m.id === pending.id ? (data as Message) : m)));
    forget(`inbox:${userId}`);
    sendPush('message', id);
  }
  async function leave(action: 'block' | 'unmatch') {
    setMenu(false);
    const res = action === 'block'
      ? await supabase.from('meet_blocks').upsert({ blocker: userId, blocked: id }, { onConflict: 'blocker,blocked' })
      : await supabase.from('meet_likes').upsert({ liker: userId, liked: id, kind: 'pass' }, { onConflict: 'liker,liked' });
    if (res.error) { setError(t('That could not be saved. Try again.')); return; }
    forgetDiscover(userId);
    nav.replace('/chats');
  }

  const messages = thread.data ?? [];
  const waiting = waitingForReply(thread.data, userId);
  const lastMine = [...messages].reverse().find((m) => m.sender === userId) ?? null;
  const compose = (
    <View style={styles.compose}>
      <Input style={styles.box} value={draft} onChangeText={type} maxLength={1000} editable={!waiting} placeholder={t('Say hello to {0}', [person.display_name])} accessibilityLabel={t('Message {0}', [person.display_name])} returnKeyType="send" onSubmitEditing={() => send(draft)} />
      <Button label={t('Send')} onPress={() => send(draft)} disabled={waiting || !draft.trim()} />
    </View>
  );
  return frame(
    <>
      <View style={styles.head}>
        <Face person={person} size={52} />
        <Pressable accessibilityRole="link" onPress={() => nav.go(`${base}/people/${person.user_id}`)} style={styles.grow}>
          <Text accessibilityRole="header" style={styles.name}>{person.display_name}, {person.age}</Text>
          <Hint>{!acting && inbox.online.has(person.user_id) ? `${t('Online')} · ` : ''}{summaryLines(person)[0] ? `${summaryLines(person)[0]} · ` : ''}{t('Vibe score {0}/{1}', [person.match.total, person.match.max])}</Hint>
        </Pressable>
      </View>
      {acting ? null : <Button kind="link" label={t('Safety options')} onPress={() => setMenu(!menu)} />}
      {menu ? (
        <Card>
          <Button kind="link" label={t('Unmatch')} onPress={() => leave('unmatch')} />
          <Button kind="link" label={t('Block {0}', [person.display_name])} onPress={() => leave('block')} />
          <Button kind="link" label={t('Report {0}', [person.display_name])} onPress={() => { setMenu(false); setReporting(true); }} />
        </Card>
      ) : null}
      {notice ? <Notice>{notice}</Notice> : null}
      {thread.error ? <ErrorText>{t(thread.error)}</ErrorText> : null}
      {!thread.data && !thread.error ? <Loading label={t('Loading…')} /> : null}
      {messages.map((m) => (
        <View key={m.id} style={m.sender === userId ? styles.mine : styles.theirs}>
          <Text style={m.sender === userId ? styles.mineText : styles.theirsText}>{m.body}</Text>
          <Text style={m.sender === userId ? styles.mineWhen : styles.when}>{stamp(m.created_at)}{m.sent_by ? ` · ${t('Sent by family')}` : ''}{m === lastMine && m.read_at ? ` · ${t('Seen')}` : ''}</Text>
        </View>
      ))}
      {thread.data && thread.data.length === 0 ? (
        <Card>
          <Strong>{t('Icebreakers')}</Strong>
          {mine.data ? <Hint>{t("Your Moon is in {0}; {1}'s is in {2}.", [t(moonSign(mine.data)), person.display_name, t(moonSign(person.keys))])}</Hint> : null}
          {STARTERS.map((s) => <Pressable key={s} accessibilityRole="button" onPress={() => send(t(s))} style={styles.starter}><Text style={styles.starterText}>{t(s)}</Text></Pressable>)}
        </Card>
      ) : null}
      {typing ? <Hint>{t('{0} is typing…', [person.display_name])}</Hint> : null}
      {error ? <ErrorText>{error}</ErrorText> : null}
      {acting ? <Hint>{t('What you send is marked "Sent by family" for both {0} and {1}.', [acting.name, person.display_name])}</Hint> : null}
      {waiting ? <Notice>{t('You have sent {0} messages. You can send more when {1} replies.', [FIRST_MESSAGES, person.display_name])}</Notice> : null}
      {reporting ? <Report person={person} userId={userId} onCancel={() => setReporting(false)} onDone={(blocked) => {
        setReporting(false);
        if (blocked) { forgetDiscover(userId); nav.replace('/chats'); } else setNotice(t('Thank you. Your report has been sent to our team.'));
      }} /> : null}
    </>,
    compose,
  );
}

const bubble = { maxWidth: '86%', borderRadius: Radius.card, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 2 } as const;
const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1 },
  name: { fontFamily: Fonts.display, fontSize: 21, color: Colors.ink },
  mine: { ...bubble, alignSelf: 'flex-end', backgroundColor: Colors.accent, borderBottomRightRadius: 6 },
  theirs: { ...bubble, alignSelf: 'flex-start', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, borderBottomLeftRadius: 6 },
  mineText: { fontFamily: Fonts.text, fontSize: 17, lineHeight: 24, color: '#fff' },
  theirsText: { fontFamily: Fonts.text, fontSize: 17, lineHeight: 24, color: Colors.ink },
  when: { fontFamily: Fonts.text, fontSize: 12, color: Colors.muted },
  mineWhen: { fontFamily: Fonts.text, fontSize: 12, color: '#e9defb', textAlign: 'right' },
  starter: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.three, paddingVertical: 6, borderRadius: Radius.card, backgroundColor: Colors.raised },
  starterText: { fontFamily: Fonts.textMedium, fontSize: 15, color: Colors.accentText },
  compose: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  box: { flex: 1, minWidth: 0 },
});
