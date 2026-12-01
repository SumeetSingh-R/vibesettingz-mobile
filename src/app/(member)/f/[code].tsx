import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Body, Button, ErrorText, Hint, Loading, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { forget, useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { useNav } from '@/lib/nav';
import { sendPush } from '@/lib/push';
import { supabase } from '@/lib/supabase';

import { Allowed } from '../family';

/** Someone opened a family invite link. */
export default function FamilyLink() {
  const t = useT();
  const nav = useNav();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { session } = useAuth();
  const invite = useRemembered<any>(`familyInvite:${code}`, async () => {
    const { data, error } = await supabase.rpc('open_family_invite', { p_code: String(code).toLowerCase() });
    if (error) throw new Error('This link could not be opened. Try again.');
    return data ?? false;
  }, { maxAge: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const family = <Button label={t('Back to family')} onPress={() => nav.replace('/family')} />;

  async function accept() {
    setBusy(true); setError(null);
    const { data, error: err } = await supabase.rpc('accept_family_invite', { p_code: invite.data.code });
    if (err || data !== true) { setError(t('That did not work. Try again in a moment.')); setBusy(false); return; }
    forget(`family:${session?.user.id}`);
    sendPush('family_joined', invite.data.person);
    nav.replace('/family');
  }
  return (
    <Screen>
      {invite.error ? <ErrorText>{t(invite.error)}</ErrorText>
        : invite.data === null ? <Loading label={t('Loading…')} />
          : !invite.data ? <><Title>{t('This link has expired')}</Title><Body>{t('A family invite works for 7 days and for one person. Ask for a new one.')}</Body><Button label={t("Go to Today's vibe")} onPress={() => nav.replace('/today')} /></>
            : invite.data.mine ? <><Title>{t('This is your own link')}</Title><Body>{t('Send it to the family member you want to invite.')}</Body>{family}</>
              : invite.data.already ? <><Title>{t('You are already helping {0}', [invite.data.name])}</Title>{family}</>
                : (
                  <>
                    <Title>{t('{0} invited you to help find their match', [invite.data.name])}</Title>
                    <Body>{t('You will use vibesettinz on their behalf. This is what {0} has allowed:', [invite.data.name])}</Body>
                    <Allowed link={invite.data} />
                    <Hint>{t('{0} sees everything you do for them, and can change or stop this at any time.', [invite.data.name])}</Hint>
                    {error ? <ErrorText>{error}</ErrorText> : null}
                    <Button label={t('Accept and start helping')} onPress={accept} busy={busy} />
                    <Button kind="link" label={t('Not now')} onPress={() => nav.replace('/today')} />
                  </>
                )}
    </Screen>
  );
}
