import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Toggle } from '@/components/form';
import { ShareLink } from '@/components/share-link';
import { Back, Body, Button, Card, Check, ErrorText, Field, Heading, Hint, Input, Loading, Notice, Screen, Strong, Title } from '@/components/ui';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { useFamily } from '@/lib/acting';
import { useAuth } from '@/lib/auth';
import { forget, useRemembered } from '@/lib/cache';
import { newCode } from '@/lib/codes';
import { SITE_URL } from '@/lib/config';
import { useT } from '@/lib/i18n';
import { useNav } from '@/lib/nav';
import { supabase } from '@/lib/supabase';
import { formatDate } from '@/shared/web/src/lib/format.js';

const MOST_HELPERS = 4;
const DID: Record<string, string> = { like: '{0} liked {1}', pass: '{0} passed on {1}', message: '{0} sent a message to {1}', suggest: '{0} suggested {1}' };
const date = (iso: string, opts?: object) => (formatDate as (iso: string, opts?: object) => string)(iso, opts);

/** What a helper may do, as short lines. Seeing and suggesting is always included. */
export function Allowed({ link }: { link: { can_like: boolean; can_chat: boolean } }) {
  const t = useT();
  const line = (ok: boolean, text: string) => <Text style={[styles.allowed, !ok && styles.not]}>{ok ? '✓' : '×'} {text}</Text>;
  return <View>{line(true, t('See people and suggest them'))}{line(link.can_like, t('Like or pass'))}{line(link.can_chat, t('Read and reply to chats'))}</View>;
}

/** Family help: the people who help me, the people I help, and everything my helpers did. */
export default function Family() {
  const t = useT();
  const nav = useNav();
  const { session } = useAuth();
  const { self } = useAccount();
  const userId = session?.user.id ?? '';
  const family = useFamily(userId || null);
  const activity = useRemembered<any[]>(userId ? `familyActivity:${userId}` : null, async () => ((await supabase.rpc('family_activity')).data ?? []) as any[], { maxAge: 0 });
  const [label, setLabel] = useState('');
  const [canLike, setCanLike] = useState(false);
  const [canChat, setCanChat] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const top = <Back label={self ? t('Profile') : t('Home')} to={self ? '/profile' : '/welcome'} />;
  if (family.error) return <Screen>{top}<ErrorText>{t(family.error)}</ErrorText></Screen>;
  if (!family.data) return <Screen>{top}<Loading label={t('Loading…')} /></Screen>;
  const { helpers, helping, invites } = family.data;
  const failed = () => setError(t('That could not be saved. Try again.'));

  async function invite() {
    if (!label.trim()) return;
    setBusy(true); setError(null);
    const { error: err } = await supabase.from('family_invites').insert({ code: newCode(), person: userId, label: label.trim().slice(0, 30), can_like: canLike, can_chat: canChat });
    setBusy(false);
    if (err) { failed(); return; }
    setLabel('');
    family.refresh();
  }
  async function change(helper: any, patch: object) {
    setError(null);
    family.set((old) => ({ ...old!, helpers: old!.helpers.map((h) => (h.helper === helper.helper ? { ...h, ...patch } : h)) }));
    const { error: err } = await supabase.from('family_links').update(patch).eq('person', userId).eq('helper', helper.helper);
    if (err) { failed(); family.refresh(); }
  }
  async function end(person: string, helper: string) {
    setError(null);
    const { error: err } = await supabase.from('family_links').delete().eq('person', person).eq('helper', helper);
    if (err) { failed(); return; }
    forget('discover:', 'meet:');
    family.refresh(); activity.refresh();
  }
  async function removeInvite(code: string) {
    const { error: err } = await supabase.from('family_invites').delete().eq('code', code);
    if (err) { failed(); return; }
    family.refresh();
  }

  return (
    <Screen>
      {top}
      <Title>{t('Family mode')}</Title>
      <Body>{t('Invite a parent to look for matches with you. You decide what they can do, you see what they did, and you can stop it at any time.')}</Body>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {helping.length ? (
        <>
          <Heading>{t('People I help')}</Heading>
          {helping.map((h) => (
            <Card key={h.person}>
              <Strong>{h.name}</Strong>
              {h.paused ? <Notice>{t('{0} has paused your help. They can turn it back on at any time.', [h.name])}</Notice>
                : !h.ready ? <Notice>{t('{0} has not set up a profile yet', [h.name])}</Notice> : (
                  <>
                    <Allowed link={h} />
                    <Button label={t('Find matches for {0}', [h.name])} onPress={() => nav.go(`/family/${h.person}/discover`)} />
                    {h.can_chat ? <Button kind="outline" label={t("Open {0}'s chats", [h.name])} onPress={() => nav.go(`/family/${h.person}/chats`)} /> : null}
                  </>
                )}
              <Button kind="link" label={t('Stop helping {0}', [h.name])} onPress={() => end(h.person, userId)} />
            </Card>
          ))}
        </>
      ) : null}
      <Heading>{t('Family who help me')}</Heading>
      {helpers.length === 0 && invites.length === 0 ? <Hint>{t('Nobody yet. Make a link below and send it to a parent.')}</Hint> : null}
      {helpers.map((h) => (
        <Card key={h.helper}>
          <Strong>{h.label}</Strong>
          <Hint>{t('Joined on {0}', [date(h.created_at)])}. {t('{0} can always see the people you can meet and suggest them to you.', [h.label])}</Hint>
          <Toggle label={t('Can like or pass for me')} checked={h.can_like} disabled={h.paused} onChange={(v) => change(h, { can_like: v })} />
          <Toggle label={t('Can read and reply to my chats')} hint={t('Their messages are marked "Sent by family"')} checked={h.can_chat} disabled={h.paused} onChange={(v) => change(h, { can_chat: v })} />
          <Toggle label={t("Pause {0}'s help", [h.label])} hint={t('They see nothing and can do nothing until you turn this off')} checked={h.paused} onChange={(v) => change(h, { paused: v })} />
          <Button small kind="danger" label={t('Remove {0}', [h.label])} onPress={() => end(userId, h.helper)} />
        </Card>
      ))}
      {invites.map((i) => (
        <Card key={i.code}>
          <Strong>{t('Invite for {0}', [i.label])}</Strong>
          <Hint>{t('Not accepted yet')}</Hint>
          <ShareLink link={`${SITE_URL}/f/${i.code}`} />
          <Allowed link={i} />
          <Hint>{t('The link works until {0}.', [date(i.expires_at, { day: 'numeric', month: 'long' })])} {t('It works for one person.')}</Hint>
          <Button kind="link" label={t('Cancel this invite')} onPress={() => removeInvite(i.code)} />
        </Card>
      ))}
      {helpers.length + invites.length < MOST_HELPERS ? (
        <Card>
          <Strong>{t('Invite someone')}</Strong>
          <Field label={t('What do you call them?')}><Input value={label} onChangeText={setLabel} maxLength={30} placeholder={t('For example Mum, Papa, Didi')} accessibilityLabel={t('What do you call them?')} /></Field>
          <Hint>{t('They can always see the people you can meet and suggest them to you. Choose what else they can do:')}</Hint>
          <Check checked={canLike} onChange={setCanLike} label={t('Like or pass for me')} />
          <Check checked={canChat} onChange={setCanChat} label={t('Read and reply to my chats')} />
          <Button label={t('Make invite link')} onPress={invite} busy={busy} disabled={!label.trim()} />
        </Card>
      ) : <Hint>{t('You can have up to {0} family helpers.', [MOST_HELPERS])}</Hint>}
      {activity.data?.length ? (
        <>
          <Heading>{t('What they did for you')}</Heading>
          <Card>
            {activity.data.map((a, n) => (
              <View key={`${a.kind}-${a.at}-${n}`} style={styles.did}><Text style={styles.didText}>{t(DID[a.kind] ?? DID.like, [a.by ?? t('A family member'), a.name ?? t('Someone')])}</Text><Hint>{date(a.at, { day: 'numeric', month: 'short' })}</Hint></View>
            ))}
          </Card>
        </>
      ) : null}
      <Hint>{t('A helper never sees your date, time or place of birth, and cannot change your profile, photos or filters, or block or report anyone for you.')}</Hint>
      {self ? null : <Button kind="outline" label={t('Add my own birth details')} onPress={() => nav.go('/welcome')} />}
      {self ? null : <Button kind="link" label={t('Sign out')} onPress={() => { supabase.auth.signOut(); }} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  allowed: { fontFamily: Fonts.textMedium, fontSize: 15, lineHeight: 24, color: Colors.good },
  not: { color: Colors.muted },
  did: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two, paddingVertical: 4 },
  didText: { flex: 1, fontFamily: Fonts.text, fontSize: 16, color: Colors.ink },
});
