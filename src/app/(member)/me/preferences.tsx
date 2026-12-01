import { useState } from 'react';

import { Select, Stepper, Toggle } from '@/components/form';
import { Back, Button, Card, Chips, Confirm, ErrorText, Field, Heading, Hint, Input, Loading, Notice, Pills, Row, Screen, Strong, Tag, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { forget, store, useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { forgetDiscover, useMeetProfile } from '@/lib/meet-data';
import { useNav } from '@/lib/nav';
import { removePhotos, type Photo } from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import { useSystem } from '@/lib/system';
import { currentLocale } from '@/shared/web/src/lib/format.js';
import { HEIGHTS, LOOKING_FOR, MANGLIK, MARITAL, RELIGIONS, TONGUES, blankPreferences, incomeOptions, regionCurrency, toList } from '@/shared/web/src/lib/meet.js';

const AGES = Array.from({ length: 63 }, (_, i) => [18 + i, String(18 + i)] as const);
const KEYS = Object.keys(blankPreferences());

/** Several choices, where choosing none means "open to all". */
function Many({ label, options: given, values, onChange }: { label: string; options: unknown; values: string[]; onChange: (next: string[]) => void }) {
  const t = useT();
  const options = given as readonly (readonly [string, string])[]; // the shared lists come from plain JavaScript
  const flip = (key: string) => onChange(key === '' ? [] : values.includes(key) ? values.filter((v) => v !== key) : [...values, key]);
  return <Field label={label}><Chips label={label} options={[['', t('Open to all')] as const, ...options.map(([key, name]) => [key, t(name)] as const)]} values={values.length ? values : ['']} onToggle={flip} /></Field>;
}

function PreferencesForm({ userId, profile, photos, saved }: { userId: string; profile: any; photos: Photo[]; saved: any | null }) {
  const t = useT();
  const nav = useNav();
  const [system] = useSystem();
  const western = system === 'western';
  const [f, setF] = useState<Record<string, any>>(() => ({ ...blankPreferences(), ...(saved ? Object.fromEntries(KEYS.map((k) => [k, saved[k]])) : {}) }));
  const [communities, setCommunities] = useState(() => (saved?.communities ?? []).join(', '));
  const [vis, setVis] = useState({ discoverable: Boolean(profile.discoverable), only_liked: Boolean(profile.only_liked) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const set = (patch: Record<string, any>) => { setF((old) => ({ ...old, ...patch })); setDone(false); };
  const scoreKey = western ? 'min_score_western' : 'min_score';
  const score = Number(f[scoreKey] ?? 0);
  // Background filters are a Vedic-first habit: shown there, and to anyone who has already set one.
  const background = !western || f.religions.length > 0 || f.mother_tongues.length > 0 || communities.trim() !== '';
  const currency = profile.income_currency ?? regionCurrency(system);

  async function flip(key: 'discoverable' | 'only_liked', value: boolean) {
    const before = vis;
    setVis({ ...vis, [key]: value });
    const { error: err } = await supabase.from('meet_profiles').update({ [key]: value }).eq('user_id', userId);
    if (err) { setVis(before); setError(t('That could not be saved. Try again.')); return; }
    store(`meet:${userId}`, { profile: { ...profile, ...vis, [key]: value }, photos });
  }
  async function save() {
    setError(null); setDone(false);
    if (f.age_min > f.age_max) { setError(t('The youngest age cannot be above the oldest.')); return; }
    setBusy(true);
    const row = { ...f, communities: toList(communities), user_id: userId };
    const { error: err } = await supabase.from('meet_preferences').upsert(row, { onConflict: 'user_id' });
    setBusy(false);
    if (err) { setError(t('Your preferences could not be saved. Try again.')); return; }
    setDone(true);
    store(`meetPrefs:${userId}`, row);
    forgetDiscover(userId);
  }
  async function removeAll() {
    setError(null);
    try {
      await removePhotos(photos);
      const a = await supabase.from('meet_preferences').delete().eq('user_id', userId);
      const b = await supabase.from('meet_profiles').delete().eq('user_id', userId);
      if (a.error || b.error) throw new Error('delete');
      forget(`meet:${userId}`, `meetPrefs:${userId}`, 'photoLink:', `discover:${userId}`);
      nav.replace('/profile');
    } catch { setConfirming(false); setError(t('Your profile could not be deleted. Try again.')); }
  }

  return (
    <>
      <Title>{t('Who I want to meet')}</Title>
      <Hint>{t('Anything you leave as "open to all" does not filter anyone out.')}</Hint>
      <Card>
        <Toggle label={t('Show me in Vibe match')} hint={vis.discoverable ? t('Everyone on vibesettinz can find you.') : t('Paused. Nobody new can find you.')} checked={vis.discoverable} onChange={(v) => flip('discoverable', v)} />
        <Toggle label={t('Only people I like can see me')} hint={t('Off by default: everyone can find you')} checked={vis.only_liked} onChange={(v) => flip('only_liked', v)} />
      </Card>
      <Heading>{t('The basics')}</Heading>
      <Select label={t('Youngest age')} empty={false} options={AGES} value={f.age_min} onChange={(v) => set({ age_min: v })} />
      <Select label={t('Oldest age')} empty={false} options={AGES} value={f.age_max} onChange={(v) => set({ age_max: v })} />
      <Select label={t('Height, at least')} empty={t('Open to all')} options={HEIGHTS as [number, string][]} value={f.height_min_cm ?? null} onChange={(v) => set({ height_min_cm: v })} />
      <Select label={t('Income, at least')} empty={t('Open to all')} options={incomeOptions(currency, t, currentLocale()) as [string, string][]} value={f.income_min ?? null} onChange={(v) => set({ income_min: v })} hint={t('Shown in your currency. People who use another currency are matched by level.')} />
      <Many label={t('Looking for')} options={LOOKING_FOR} values={f.looking_for} onChange={(v) => set({ looking_for: v })} />
      <Many label={t('Marital status')} options={MARITAL} values={f.marital_statuses} onChange={(v) => set({ marital_statuses: v })} />
      {background ? (
        <>
          <Heading>{t('Background')}</Heading>
          <Many label={t('Religion')} options={(RELIGIONS as string[]).map((x) => [x, x] as const)} values={f.religions} onChange={(v) => set({ religions: v })} />
          <Many label={t('Mother tongue')} options={(TONGUES as string[]).map((x) => [x, x] as const)} values={f.mother_tongues} onChange={(v) => set({ mother_tongues: v })} />
          <Field label={t('Community')} hint={t('Separate more than one with commas.')}><Input value={communities} onChangeText={(v) => { setCommunities(v); setDone(false); }} placeholder={t('Open to all')} accessibilityLabel={t('Community')} /></Field>
        </>
      ) : null}
      <Heading>{western ? t('Vibe score') : t('Kundli')}</Heading>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}><Strong>{t('Lowest vibe score to show me')}</Strong><Tag kind="you" label={t('Vibe score {0}/{1}', [score, western ? 100 : 36])} /></Row>
        <Stepper label={t('Lowest vibe score to show me')} value={score} min={0} max={western ? 90 : 30} step={western ? 5 : 1} onChange={(v) => set({ [scoreKey]: v })} />
        <Hint>{score === 0 ? t('Showing everyone, whatever the score.') : western ? t('You will see only people at or above this score.') : score < 18 ? t('Includes matches below the traditional pass mark of 18.') : score === 18 ? t('18 is the traditional pass mark.') : t('Stricter than the traditional pass mark, so you will see fewer people.')}</Hint>
      </Card>
      {/* A Vedic filter: shown to people reading in Vedic, and to anyone who has already set it. */}
      {western && f.manglik === 'any' ? null : <Field label={t('Manglik')}><Pills label={t('Manglik')} options={(MANGLIK as [string, string][]).map(([key, name]) => [key, t(name)] as const)} value={f.manglik} onChange={(v) => set({ manglik: v })} /></Field>}
      {error ? <ErrorText>{error}</ErrorText> : null}
      {done ? <Notice>{t('Saved.')}</Notice> : null}
      <Button label={t('Save my preferences')} onPress={save} busy={busy} />
      <Heading>{t('Delete my Vibe match profile')}</Heading>
      <Hint>{t('This removes your photos, details and preferences. Your charts and readings stay.')}</Hint>
      {confirming
        ? <Confirm question={t('Delete it for good?')} yes={t('Delete it')} no={t('Keep it')} onYes={removeAll} onNo={() => setConfirming(false)} />
        : <Button kind="outline" label={t('Delete my profile')} onPress={() => setConfirming(true)} />}
    </>
  );
}

/** Preferences, discovery and safety for Vibe match. */
export default function MeetPreferences() {
  const t = useT();
  const nav = useNav();
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const meet = useMeetProfile(userId);
  const prefs = useRemembered<any>(userId ? `meetPrefs:${userId}` : null, async () => {
    const { data, error } = await supabase.from('meet_preferences').select('*').eq('user_id', userId!).maybeSingle();
    if (error) throw new Error('Your preferences could not be loaded. Refresh the page to try again.');
    return data ?? false;
  }, { maxAge: 60 * 1000 });
  const failed = meet.error ?? prefs.error;
  return (
    <Screen>
      <Back label={t('My profile')} to="/me" />
      {failed ? <ErrorText>{t(failed)}</ErrorText>
        : !userId || !meet.data || prefs.data === null ? <Loading label={t('Loading your preferences…')} />
          : !meet.data.profile ? <><Title>{t('Who I want to meet')}</Title><Hint>{t('Set up the profile other people will see, then come back here to find your matches.')}</Hint><Button label={t('Set up my profile')} onPress={() => nav.replace('/me')} /></>
            : <PreferencesForm key={userId} userId={userId} profile={meet.data.profile} photos={meet.data.photos} saved={prefs.data || null} />}
    </Screen>
  );
}
