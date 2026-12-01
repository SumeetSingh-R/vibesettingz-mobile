import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { api } from '@/lib/api';
import { useRemembered } from '@/lib/cache';
import { useLanguage, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { todayISO } from '@/shared/web/src/lib/format.js';

import { Body, Button, Confirm, ErrorText, Heading, Hint, Input, Loading, Title } from './ui';

const SUGGESTIONS = ['When is a good period for marriage?', 'What kind of work suits me?', 'How do the next two years look for money?', 'What is my current period about?'];
const LIMIT = 10;
type Message = { id: string; role: 'user' | 'assistant'; content: string; language: string };

/** An answer as paragraphs and short lists, with its closing "Based on:" line set apart. */
function Answer({ text, basedOnLabel }: { text: string; basedOnLabel: string }) {
  const lines = text.split('\n');
  let basis: string | null = null;
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = /^\s*(?:Based on|आधार)\s*[:：]\s*(.+)$/i.exec(lines[i]);
    if (m) { basis = m[1]; lines.splice(i, 1); break; }
    if (lines[i].trim()) break;
  }
  const blocks = lines.join('\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const bullet = /^\s*(?:[-•]|\d+[.)])\s+/;
  return (
    <>
      {blocks.map((block, i) => {
        const rows = block.split('\n');
        return rows.length > 1 && rows.every((r) => bullet.test(r))
          ? <View key={i} style={styles.bullets}>{rows.map((r, j) => <Body key={j}>• {r.replace(bullet, '')}</Body>)}</View>
          : <Body key={i}>{block}</Body>;
      })}
      {basis ? <Hint><Text style={styles.basis}>{basedOnLabel}:</Text> {basis}</Hint> : null}
    </>
  );
}

/** Questions about one saved chart, answered from that chart. The conversation is kept with the account. */
export function AskChart({ profileId, title, page = false, onAsked }: { profileId: string; title?: string; page?: boolean; onAsked?: () => void }) {
  const [language] = useLanguage();
  const t = useT();
  const thread = useRemembered<Message[]>(`chat:${profileId}`, async () => {
    const { data, error: err } = await supabase.from('chat_messages').select('id, role, content, language').eq('birth_profile_id', profileId).order('created_at', { ascending: false }).limit(40);
    if (err) throw new Error(t('The conversation could not be loaded.'));
    return (data as Message[]).reverse();
  }, { maxAge: 0 });
  const messages = thread.data ?? (thread.error ? [] : null);
  const setMessages = thread.set;
  const [remaining, setRemaining] = useState<number | null>(null);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    let live = true;
    supabase.from('ai_usage').select('count').eq('kind', 'ask').eq('day', todayISO('Asia/Kolkata')).maybeSingle()
      .then((usage) => { if (live) setRemaining(usage.error ? null : LIMIT - ((usage.data as { count: number } | null)?.count ?? 0)); });
    return () => { live = false; };
  }, [profileId]);

  async function ask(text: string) {
    const q = text.trim();
    if (q.length < 3 || busy) return;
    setBusy(true); setError(null);
    const pending: Message = { id: `pending-${Date.now()}`, role: 'user', content: q, language };
    setMessages((list) => [...(list ?? []), pending]);
    setQuestion('');
    onAsked?.();
    try {
      const data = await api<{ answer: string; remaining: number }>('/api/ask', { method: 'POST', auth: true, body: { birthProfileId: profileId, question: q, language } });
      setMessages((list) => [...(list ?? []), { id: `answer-${Date.now()}`, role: 'assistant', content: data.answer, language }]);
      setRemaining(data.remaining);
      onAsked?.();
    } catch (e) {
      // The question was not answered, so take it back out of the thread and return it to the box.
      setMessages((list) => (list ?? []).filter((m) => m !== pending));
      setQuestion(q);
      setError((e as Error).message);
    } finally { setBusy(false); }
  }
  async function clear() {
    const { error: err } = await supabase.from('chat_messages').delete().eq('birth_profile_id', profileId);
    setConfirmClear(false);
    if (err) setError(t('The conversation could not be deleted. Try again.'));
    else setMessages([]);
  }

  const used = remaining !== null && remaining <= 0;
  const suggestions = messages && messages.length < 6 && !busy ? SUGGESTIONS.map((s) => t(s)).filter((s) => !messages.some((m) => m.content === s)) : [];
  return (
    <View style={styles.wrap}>
      {page ? <Title>{title ?? t('Ask about this chart')}</Title> : <Heading>{title ?? t('Ask about this chart')}</Heading>}
      <Hint>{t('Ask in your own words. The answer is written from this chart, not from a sign.')}</Hint>
      {messages === null ? <Loading label={t('Loading the conversation…')} /> : null}
      {messages?.map((m) => (
        <View key={m.id} style={m.role === 'user' ? styles.q : styles.a}>
          {m.role === 'user' ? <Text style={styles.qText}>{m.content}</Text> : <Answer text={m.content} basedOnLabel={t('Based on')} />}
        </View>
      ))}
      {busy ? <View style={styles.a}><Loading label={t('Reading the chart…')} /></View> : null}
      {suggestions.length ? (
        <View style={styles.chips} accessibilityLabel={t('Questions to start with')}>
          {suggestions.map((s) => <Pressable key={s} accessibilityRole="button" disabled={used} onPress={() => ask(s)} style={[styles.chip, used && styles.off]}><Text style={styles.chipText}>{s}</Text></Pressable>)}
        </View>
      ) : null}
      {error ? <ErrorText>{t(error)}</ErrorText> : null}
      <View style={styles.form}>
        <Input style={styles.box} value={question} onChangeText={setQuestion} maxLength={500} placeholder={t('When is a good period for…')} editable={!busy && !used} returnKeyType="send" onSubmitEditing={() => ask(question)} accessibilityLabel={title ?? t('Ask about this chart')} />
        <Button label={t('Ask')} onPress={() => ask(question)} disabled={busy || used || question.trim().length < 3} />
      </View>
      <Hint>
        {remaining !== null ? `${t('{0} of {1} questions left today.', [Math.max(0, remaining), LIMIT])} ` : ''}
        {t("Your question, your age and this chart's planet positions go to an AI model (Claude) to write the answer. Your name, email, birth date and birth place are not sent. Answers are for reflection, not certainties.")}
      </Hint>
      {messages?.length ? (
        confirmClear
          ? <Confirm question={t('Delete every question and answer here?')} yes={t('Delete them')} no={t('Keep them')} onYes={clear} onNo={() => setConfirmClear(false)} />
          : <Button kind="link" label={t('Clear this conversation')} onPress={() => setConfirmClear(true)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  q: { alignSelf: 'flex-end', maxWidth: '88%', backgroundColor: Colors.accent, borderRadius: Radius.card, borderBottomRightRadius: 6, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  qText: { fontFamily: Fonts.text, fontSize: 17, lineHeight: 25, color: '#fff' },
  a: { alignSelf: 'flex-start', maxWidth: '96%', backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, borderBottomLeftRadius: 6, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: Spacing.two },
  bullets: { gap: 4 },
  basis: { fontFamily: Fonts.textBold },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.three, paddingVertical: 6, borderRadius: Radius.card, backgroundColor: Colors.raised },
  chipText: { fontFamily: Fonts.textMedium, fontSize: 15, color: Colors.accentText },
  off: { opacity: 0.5 },
  form: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  box: { flex: 1, minWidth: 0 },
});
