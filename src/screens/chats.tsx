import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Face } from '@/components/face';
import { Body, Button, Card, ErrorText, Hint, Loading, Screen, Strong, Tag, Title } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { Acting, useActor } from '@/lib/acting';
import { useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { useInbox } from '@/lib/inbox';
import { useDiscover, useMeetProfile } from '@/lib/meet-data';
import { useNav } from '@/lib/nav';
import { supabase } from '@/lib/supabase';
import { currentLocale } from '@/shared/web/src/lib/format.js';

/** The people the person has matched with (both liked each other). Null while loading. */
export function useMatches() {
  const { userId, acting, base } = useActor();
  const { self } = useAccount();
  const meet = useMeetProfile(userId);
  const { data: people } = useDiscover(userId, meet.data?.profile ?? null, self?.id ?? null, Boolean(acting));
  const ready = meet.data && (!meet.data.profile || people);
  return { userId, selfId: self?.id ?? null, acting, base, hasProfile: Boolean(meet.data?.profile), matches: ready ? (people ?? []).filter((p) => p.liked_me && p.my_kind === 'like') : null };
}
/** When a message was sent, as briefly as a list row needs: the time today, otherwise the day. */
function shortTime(iso: string) {
  const when = new Date(iso);
  return when.toDateString() === new Date().toDateString() ? when.toLocaleTimeString(currentLocale(), { hour: 'numeric', minute: '2-digit' }) : when.toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' });
}

function List() {
  const t = useT();
  const nav = useNav();
  const { userId, acting, base, hasProfile, matches } = useMatches();
  const inbox = useRemembered<any[]>(`inbox:${userId}`, async () => {
    // always say whose: a family helper's sign-in can read two people's chats
    const { data, error } = await supabase.from('meet_messages').select('id, sender, recipient, body, created_at, read_at').or(`sender.eq.${userId},recipient.eq.${userId}`).order('created_at', { ascending: false }).limit(300);
    if (error) throw new Error('Your chats could not be loaded. Refresh the page to try again.');
    return data ?? [];
  }, { maxAge: 0 });
  const { listen, online } = useInbox();
  const reload = inbox.refresh;
  useEffect(() => listen(() => reload()), [listen, reload]);
  const discover = acting ? `${base}/discover` : '/match';

  if (acting && !acting.can_chat) return <><Title>{t('Chats')}</Title><Body>{t('{0} has not let family read or reply to chats. Only they can change that.', [acting.name])}</Body><Button label={t('Go to Vibe match')} onPress={() => nav.replace(discover)} /></>;
  if (!matches) return <Loading label={t('Loading…')} />;
  if (!hasProfile && acting) return <><Title>{t('{0} has not set up a profile yet', [acting.name])}</Title><Button label={t('Back to family')} onPress={() => nav.replace('/family')} /></>;
  if (!hasProfile) return <><Title>{t('Chats')}</Title><Body>{t('Set up the profile other people will see, then come back here to find your matches.')}</Body><Button label={t('Set up my profile')} onPress={() => nav.go('/me')} /></>;

  const rows = matches.map((p) => {
    const mine = (inbox.data ?? []).filter((m) => m.sender === p.user_id || m.recipient === p.user_id);
    return { p, last: mine[0] ?? null, unread: mine.filter((m) => m.sender === p.user_id && !m.read_at).length };
  }).sort((a, b) => String(b.last?.created_at ?? '').localeCompare(String(a.last?.created_at ?? '')));

  return (
    <>
      <Title>{t('Chats')}</Title>
      <Hint>{acting ? t('People {0} matched with.', [acting.name]) : t('People you liked who liked you back.')}</Hint>
      {inbox.error ? <ErrorText>{t(inbox.error)}</ErrorText> : null}
      {rows.length === 0 ? (
        <Card><Body>{acting ? t('No matches yet.') : t('No matches yet. Like someone in Vibe match; when they like you back, they appear here.')}</Body><Button label={t('Go to Vibe match')} onPress={() => nav.replace(discover)} /></Card>
      ) : rows.map(({ p, last, unread }) => (
        <Pressable key={p.user_id} accessibilityRole="link" onPress={() => nav.go(`${base}/chats/${p.user_id}`)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View>
            <Face person={p} size={56} />
            {!acting && online.has(p.user_id) ? <View style={styles.dot} accessibilityLabel={t('Online')} /> : null}
          </View>
          <View style={styles.grow}>
            <Strong numberOfLines={1}>{p.display_name}, {p.age}</Strong>
            <Hint numberOfLines={1}>{last ? `${last.sender === p.user_id ? '' : `${t('You')}: `}${last.body}` : t('You matched. Say hello.')}</Hint>
          </View>
          <View style={styles.meta}>
            {last ? <Hint>{shortTime(last.created_at)}</Hint> : null}
            {unread ? <View accessibilityLabel={t('{0} new messages', [unread])}><Tag kind="focus" label={String(unread)} /></View> : null}
          </View>
        </Pressable>
      ))}
      {acting ? null : (
        <Pressable accessibilityRole="link" onPress={() => nav.go('/invite')}>
          <Card><Strong>{t('Vibe check with someone you know')}</Strong><Hint>{t('Send a link and compare your charts')}</Hint></Card>
        </Pressable>
      )}
      <Hint>{t('You can only chat after you have both liked each other. You can block or report from any chat.')}</Hint>
    </>
  );
}

/** Everyone the person has matched with, the newest conversation first. */
export function ChatsScreen({ tabs = false }: { tabs?: boolean }) {
  return <Screen tabs={tabs}><Acting><List /></Acting></Screen>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, padding: Spacing.two },
  pressed: { backgroundColor: Colors.raised },
  grow: { flex: 1 },
  meta: { alignItems: 'flex-end', gap: 4 },
  dot: { position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: Colors.good, borderWidth: 2, borderColor: Colors.surface },
});
