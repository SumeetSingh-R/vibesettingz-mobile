import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { MatchResult, useMe } from '@/components/match-result';
import { Body, Button, ErrorText, Loading, Screen, Title } from '@/components/ui';
import { useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { saveOwnKeys } from '@/lib/meet-data';
import { useNav } from '@/lib/nav';
import { sendPush } from '@/lib/push';
import { write } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { useSystem } from '@/lib/system';
import { scoreBetween } from '@/shared/web/src/lib/meet.js';

/** Someone opened a "vibe check" invite link. */
export default function InviteLink() {
  const [system] = useSystem();
  const t = useT();
  const nav = useNav();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { userId, self, me } = useMe();
  const invite = useRemembered<any>(`invite:${code}`, async () => {
    const { data, error } = await supabase.rpc('open_invite', { p_code: String(code).toLowerCase() });
    if (error) throw new Error('This link could not be opened. Try again.');
    return data ?? false;
  }, { maxAge: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!self) {
    return (
      <Screen>
        <Title>{t('Someone sent you a vibe check')}</Title>
        <Body>{t('Add your birth details first. It takes a minute, and you get your own chart too.')}</Body>
        <Button label={t('Add my birth details')} onPress={() => { write('pending.link', `/m/${code}`); nav.replace('/welcome'); }} />
      </Screen>
    );
  }
  async function accept() {
    setBusy(true); setError(null);
    try {
      await saveOwnKeys(userId, self!.id);
      const { data, error: err } = await supabase.rpc('accept_invite', { p_code: invite.data.code });
      if (err || data !== true) throw new Error('accept');
      invite.set((old: any) => ({ ...old, accepted: true }));
      sendPush('invite_accepted', invite.data.inviter.user_id);
    } catch { setError(t('That did not work. Try again in a moment.')); } finally { setBusy(false); }
  }
  const data = invite.data;
  const match = data && data.accepted && me && data.inviter?.keys ? scoreBetween(me, data.inviter, system) : null;
  return (
    <Screen>
      {invite.error ? <ErrorText>{t(invite.error)}</ErrorText>
        : data === null ? <Loading label={t('Loading…')} />
          : !data ? <><Title>{t('This link has expired')}</Title><Body>{t('Invite links work for 7 days. Ask for a new one.')}</Body><Button label={t("Go to Today's vibe")} onPress={() => nav.replace('/today')} /></>
            : data.mine ? <><Title>{t('This is your own link')}</Title><Body>{t('Send it to someone you know. You will see the match when they accept.')}</Body><Button label={t('Open my link')} onPress={() => nav.replace('/invite')} /></>
              : match ? (
                <>
                  <Title>{t('You and {0}', [data.inviter.name])}</Title>
                  <MatchResult match={match} name={data.inviter.name} />
                  <Button kind="outline" label={t('Make my own link')} onPress={() => nav.replace('/invite')} />
                  <Button kind="link" label={t("Go to Today's vibe")} onPress={() => nav.replace('/today')} />
                </>
              ) : (
                <>
                  <Title>{t('{0} sent you a vibe check', [data.inviter.name])}</Title>
                  <Body>{t('If you accept, you both see your vibe score. They see the result and your first name, nothing else.')}</Body>
                  {error ? <ErrorText>{error}</ErrorText> : null}
                  <Button label={t('See our vibe score')} onPress={accept} busy={busy} />
                  <Button kind="link" label={t('Not now')} onPress={() => nav.replace('/today')} />
                </>
              )}
    </Screen>
  );
}
