import { useState } from 'react';

import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

import { Dialog } from './form';
import { Button, Check, ErrorText, Field, Heading, Hint, Input, Pills } from './ui';

const REASONS = [['fake', 'Fake profile'], ['photos', 'Unsuitable photos'], ['abusive', 'Rude or abusive messages'], ['money', 'Asking for money'], ['other', 'Something else']] as const;

/** Report someone to the team, and by default block them too. `onDone(blocked)` is called once it is sent. */
export function Report({ person, userId, onDone, onCancel }: { person: { user_id: string; display_name: string }; userId: string; onDone: (blocked: boolean) => void; onCancel: () => void }) {
  const t = useT();
  const [reason, setReason] = useState<string>('abusive');
  const [details, setDetails] = useState('');
  const [block, setBlock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function send() {
    setError(null); setBusy(true);
    const { error: err } = await supabase.from('meet_reports').insert({ reporter: userId, reported: person.user_id, reason, details: details.trim() });
    if (err) { setBusy(false); setError(t('Your report could not be sent. Try again.')); return; }
    if (block) await supabase.from('meet_blocks').upsert({ blocker: userId, blocked: person.user_id }, { onConflict: 'blocker,blocked' });
    setBusy(false);
    onDone(block);
  }
  return (
    <Dialog visible onClose={onCancel}>
      <Heading>{t('Report {0}', [person.display_name])}</Heading>
      <Hint>{t('Our team reads every report. They see what you write here, not your conversation.')}</Hint>
      <Pills label={t('Reason')} options={REASONS.map(([key, name]) => [key, t(name)] as const)} value={reason} onChange={setReason} />
      <Field label={t('What happened? (optional)')}><Input multiline maxLength={500} value={details} onChangeText={setDetails} accessibilityLabel={t('What happened? (optional)')} /></Field>
      <Check checked={block} onChange={setBlock} label={t('Also block {0}', [person.display_name])} />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Button label={t('Send report')} onPress={send} busy={busy} />
      <Button kind="link" label={t('Cancel')} onPress={onCancel} />
    </Dialog>
  );
}
