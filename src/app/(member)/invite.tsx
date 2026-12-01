import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MatchResult, useMe } from '@/components/match-result';
import { ShareLink } from '@/components/share-link';
import { Back, Body, Button, Card, ErrorText, Heading, Hint, Loading, Screen, Strong, Tag, Title } from '@/components/ui';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useRemembered } from '@/lib/cache';
import { newCode } from '@/lib/codes';
import { SITE_URL } from '@/lib/config';
import { useT } from '@/lib/i18n';
import { saveOwnKeys } from '@/lib/meet-data';
import { supabase } from '@/lib/supabase';
import { useSystem } from '@/lib/system';
import { formatDate } from '@/shared/web/src/lib/format.js';
import { scoreBetween } from '@/shared/web/src/lib/meet.js';

const date = (iso: string, opts?: object) => (formatDate as (iso: string, opts?: object) => string)(iso, opts);

/** The member's own invite link, and everyone who has accepted it. */
export default function Invite() {
  const [system] = useSystem();
  const t = useT();
  const { userId, self, me, keysError } = useMe();
  const invites = useRemembered<any[]>(userId ? `invites:${userId}` : null, async () => {
    const { data, error } = await supabase.rpc('my_invites');
    if (error) throw new Error('Your links could not be loaded. Refresh the page to try again.');
    return (data ?? []) as any[];
  }, { maxAge: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const active = invites.data?.find((i) => i.active) ?? null;
  const accepted = (invites.data ?? []).flatMap((i) => i.accepts as any[]).filter((p, n, all) => p.keys && all.findIndex((x) => x.user_id === p.user_id) === n);

  async function create() {
    if (!self) return;
    setBusy(true); setError(null);
    try {
      await saveOwnKeys(userId, self.id); // the other person's result is worked out from these
      const { error: err } = await supabase.from('meet_invites').insert({ code: newCode(), inviter: userId });
      if (err) throw new Error('create');
      invites.refresh();
    } catch { setError(t('Your link could not be made. Try again.')); } finally { setBusy(false); }
  }
  const steps: [string, string][] = [
    [t('Share your link'), t('On any chat app, with one person or a few.')],
    [t('They add their birth details'), t('It takes a minute, and they get their own chart too.')],
    [t('You both see the match'), t('The score, the reasons in plain words, and what to talk about.')],
  ];
  return (
    <Screen>
      <Back label={t('Chats')} to="/chats" />
      <Title>{t('Vibe check with someone you know')}</Title>
      <Body>{t('Send them a link. When they add their birth details, you both see how your charts fit.')}</Body>
      {invites.error || keysError ? <ErrorText>{t(invites.error ?? 'Your chart could not be read. Open your chart once, then try again.')}</ErrorText> : null}
      {!invites.data && !invites.error ? <Loading label={t('Loading…')} /> : null}
      {invites.data ? (
        <Card>
          {active ? (
            <>
              <Hint>{t('Your link')}</Hint>
              <ShareLink link={`${SITE_URL}/m/${active.code}`} />
              <Hint>{t('The link works until {0}.', [date(active.expires_at, { day: 'numeric', month: 'long' })])}</Hint>
            </>
          ) : (
            <>
              <Body>{t('Make a link to share on any chat app. It works for 7 days, for one person or a few.')}</Body>
              <Button label={t('Make my link')} onPress={create} busy={busy} />
            </>
          )}
          {error ? <ErrorText>{error}</ErrorText> : null}
        </Card>
      ) : null}
      {steps.map(([title, hint], n) => (
        <View key={title} style={styles.step}><Text style={styles.number}>{n + 1}</Text><View style={styles.grow}><Strong>{title}</Strong><Hint>{hint}</Hint></View></View>
      ))}
      {accepted.length ? (
        <>
          <Heading>{t('Accepted')}</Heading>
          {accepted.map((p) => {
            const match = me ? scoreBetween(me, p, system) : null;
            return (
              <Card key={p.user_id}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === p.user_id }} onPress={() => setOpen(open === p.user_id ? null : p.user_id)} style={styles.person}>
                  <Strong>{p.name}</Strong>
                  <Hint>{t('Accepted on {0}', [date(p.accepted_at)])}</Hint>
                  {match ? <Tag kind="you" label={`${t('Vibe score {0}/{1}', [match.total, match.max])} · ${t(match.band)}`} /> : null}
                </Pressable>
                {open === p.user_id && match ? <MatchResult match={match} name={p.name} /> : null}
              </Card>
            );
          })}
        </>
      ) : null}
      <Hint>{t('They see the result and your first name. Your birth details and photos stay private.')}</Hint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  number: { width: 30, height: 30, borderRadius: 15, overflow: 'hidden', textAlign: 'center', lineHeight: 30, backgroundColor: Colors.raised, color: Colors.accentText, fontFamily: Fonts.textBold, fontSize: 15 },
  grow: { flex: 1 },
  person: { gap: 2 },
});
