import { useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { CityField } from '@/components/city-field';
import { Face } from '@/components/face';
import { Select, Toggle } from '@/components/form';
import { PhotoGrid } from '@/components/photo-grid';
import { Back, Body, Button, Card, ErrorText, Field, Fold, Heading, Hint, Input, Loading, Notice, Pills, Screen, Strong, Title, type ScrollRef } from '@/components/ui';
import { ChipList } from '@/components/why';
import { Colors, Spacing } from '@/constants/theme';
import { useAccount, type BirthProfile } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { SITE_URL } from '@/lib/config';
import { store, useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { forgetDiscover, saveOwnKeys, useMeetProfile } from '@/lib/meet-data';
import { useNav } from '@/lib/nav';
import type { Photo } from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import { useSystem } from '@/lib/system';
import { SIGNS, currentLocale } from '@/shared/web/src/lib/format.js';
import { CUISINES, CURRENCIES, DIETS, DRINKING, FAMILY_TYPES, GENDERS, HEIGHTS, INTERESTED_IN, LOOKING_FOR, MARITAL, RELIGIONS, SMOKING, TONGUES, ageOn, blankProfile, completeness, incomeOptions, regionCurrency, toList } from '@/shared/web/src/lib/meet.js';

const FIELDS = Object.keys(blankProfile(null));
type Options = readonly (readonly [string, string])[];

function MeForm({ userId, self, saved, photos: firstPhotos, cacheKey }: { userId: string; self: BirthProfile; saved: any | null; photos: Photo[]; cacheKey: string }) {
  const t = useT();
  const nav = useNav();
  const [system] = useSystem();
  const western = system === 'western';
  const [p, setP] = useState<Record<string, any>>(() => { const blank: Record<string, any> = { ...blankProfile(self), income_currency: regionCurrency(system) }; return saved ? Object.fromEntries(FIELDS.map((k) => [k, saved[k] ?? blank[k]])) : blank; });
  const [interestText, setInterestText] = useState(() => (saved?.interests ?? []).join(', '));
  const [photos, setPhotos] = useState(firstPhotos);
  const [exists, setExists] = useState(Boolean(saved));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const set = (patch: Record<string, any>) => { setP((old) => ({ ...old, ...patch })); setDone(false); };
  const text = (key: string, max: number) => ({ value: p[key] ?? '', maxLength: max, onChangeText: (v: string) => set({ [key]: v }) });
  // The shared lists come from plain JavaScript, so their shape is stated here.
  const tr = (options: unknown) => (options as Options).map(([key, name]) => [key, t(name)] as const);

  const facts = useRemembered<any>(`meetFacts:${self.id}`, async () => {
    const { data } = await supabase.from('charts').select('lagna:data->vedic->lagna->>rashi, moon:data->vedic->>moonSign, star:data->vedic->dasha->>moonNakshatra').eq('birth_profile_id', self.id).eq('system', 'vedic').maybeSingle();
    return data ?? {};
  }, { maxAge: 10 * 60 * 1000 });
  const suspension = useRemembered<any>(`suspension:${userId}`, async () => (await supabase.from('meet_suspensions').select('reason').eq('user_id', userId).maybeSingle()).data ?? false, { maxAge: 60 * 1000 });
  const signs = useRemembered<any>(western ? `ownSigns:${userId}` : null, () => saveOwnKeys(userId, self.id).catch(() => ({})), { maxAge: 10 * 60 * 1000 });

  const interests: string[] = toList(interestText);
  const state = completeness({ ...p, interests }, photos.length, western);
  // A Western-first member who filled these in earlier keeps them, folded away: still theirs to change or clear.
  const [hadBackground] = useState(() => ['religion', 'community', 'mother_tongue', 'gotra', 'parents', 'siblings'].some((k) => String(saved?.[k] ?? '').trim()) || Boolean(saved?.family_type));
  const background = !western || hadBackground;
  const withOwn = (list: string[], own: string) => (own && !list.includes(own) ? [...list, own] : list).map((x) => [x, t(x)] as const);
  const age = ageOn(self.birth_date);

  function changePhotos(next: Photo[]) {
    setPhotos(next);
    store(cacheKey, { profile: exists ? { ...p, interests, user_id: userId } : null, photos: next });
  }
  async function save() {
    setError(null); setDone(false);
    if (!String(p.display_name).trim()) { setError(t('Add the name you want shown on your profile.')); return; }
    if (!p.gender || !p.interested_in) { setError(t('Choose who you are and who you want to meet.')); return; }
    setBusy(true);
    const row = { ...p, display_name: String(p.display_name).trim(), interests, user_id: userId };
    const { error: err } = await supabase.from('meet_profiles').upsert(row, { onConflict: 'user_id' });
    setBusy(false);
    if (err) { setError(t('Your profile could not be saved. Check the details and try again.')); return; }
    setExists(true); setDone(true);
    saveOwnKeys(userId, self.id).catch(() => {});
    forgetDiscover(userId);
    store(cacheKey, { profile: row, photos });
  }

  const income = (
    <>
      <Select label={t('Income')} options={incomeOptions(p.income_currency, t, currentLocale()) as [string, string][]} value={p.income_range ?? null} onChange={(v) => set({ income_range: v })} />
      <Select label={t('Currency')} empty={false} options={CURRENCIES as [string, string][]} value={p.income_currency} onChange={(v) => set({ income_currency: v, income_range: null })} />
    </>
  );
  const familyFields = (
    <>
      <Hint>{t('People filter on these, so filling them in gets you seen by the right matches. Switch off any you would rather keep to yourself.')}</Hint>
      <Select label={t('Religion')} options={withOwn(RELIGIONS, p.religion)} value={p.religion || null} onChange={(v) => set({ religion: v ?? '' })} />
      <Field label={t('Community')}><Input {...text('community', 60)} placeholder={t('For example Rajput, Patel, Iyer')} /></Field>
      <Select label={t('Mother tongue')} options={withOwn(TONGUES, p.mother_tongue)} value={p.mother_tongue || null} onChange={(v) => set({ mother_tongue: v ?? '' })} />
      <Field label={t('Gotra (optional)')}><Input {...text('gotra', 40)} accessibilityLabel={t('Gotra (optional)')} /></Field>
      <Select label={t('Family')} options={tr(FAMILY_TYPES)} value={p.family_type ?? null} onChange={(v) => set({ family_type: v })} />
      {western ? null : income}
      <Field label={t('Parents')}><Input {...text('parents', 120)} placeholder={t('For example: father runs a shop, mother teaches')} /></Field>
      <Field label={t('Siblings')}><Input {...text('siblings', 120)} placeholder={t('For example: one elder sister')} /></Field>
      <Toggle label={t('Show my religion')} checked={Boolean(p.show_religion)} onChange={(v) => set({ show_religion: v })} />
      <Toggle label={t('Show my community')} checked={Boolean(p.show_community)} onChange={(v) => set({ show_community: v })} />
      {western ? null : <Toggle label={t('Show my income')} hint={t('Only ever shown as a range')} checked={Boolean(p.show_income)} onChange={(v) => set({ show_income: v })} />}
      <Hint>{t('None of these change your vibe score.')}</Hint>
    </>
  );

  return (
    <>
      <View style={styles.head}>
        <Face person={{ display_name: String(p.display_name || self.name), photos: photos[0] ? [photos[0].path] : [] }} size={84} />
        <View style={styles.grow}>
          <Title>{String(p.display_name).trim() || self.name}, {age}</Title>
          <Hint>{exists ? t('This is how others will see you.') : t('Set up the profile other people will see.')}</Hint>
        </View>
      </View>
      {suspension.data ? <Notice>{t('An admin has hidden your profile from Vibe match for now.')}{suspension.data.reason ? ` ${t('Reason given: {0}', [suspension.data.reason])}` : ''}</Notice> : null}
      <Card>
        <Strong>{t('Profile {0}% complete', [state.percent])}</Strong>
        <Hint>{state.next ? t(state.next) : t('Nothing missing.')}</Hint>
        <View style={styles.bar}><View style={[styles.barFill, { width: `${state.percent}%` }]} /></View>
      </Card>
      <Heading>{t('Photos')}</Heading>
      <PhotoGrid userId={userId} photos={photos} onChange={changePhotos} />

      <Heading>{t('About you')}</Heading>
      <Field label={t('Name shown on your profile')}><Input {...text('display_name', 40)} autoComplete="given-name" accessibilityLabel={t('Name shown on your profile')} /></Field>
      <Field label={t('I am')}><Pills label={t('I am')} options={tr(GENDERS)} value={p.gender} onChange={(v) => set({ gender: v })} /></Field>
      <Field label={t('Show me')}><Pills label={t('Show me')} options={tr(INTERESTED_IN)} value={p.interested_in} onChange={(v) => set({ interested_in: v })} /></Field>
      <Field label={t("I'm looking for")}><Pills label={t("I'm looking for")} options={tr(LOOKING_FOR)} value={p.looking_for} onChange={(v) => set({ looking_for: v })} /></Field>
      <Field label={t('Perks of dating me')} hint={t('{0} of 300 characters', [String(p.about ?? '').length])}><Input multiline {...text('about', 300)} placeholder={t('One or two lines that sound like you.')} /></Field>

      <Heading>{t('The basics')}</Heading>
      <Select label={t('Height')} options={HEIGHTS as [number, string][]} value={p.height_cm ?? null} onChange={(v) => set({ height_cm: v })} />
      <CityField label={t('Lives in')} value={p.city ?? ''} onChange={(v) => set({ city: v })} />
      <Field label={t('Education')}><Input {...text('education', 80)} placeholder={t('Highest degree')} /></Field>
      <Field label={t('Work')}><Input {...text('work', 80)} placeholder={t('What you do')} /></Field>
      <Select label={t('Marital status')} options={tr(MARITAL)} value={p.marital_status ?? null} onChange={(v) => set({ marital_status: v })} />
      <Select label={t('Food')} options={tr(DIETS)} value={p.diet ?? null} onChange={(v) => set({ diet: v })} />
      <Select label={t('Drinking')} options={tr(DRINKING)} value={p.drinking ?? null} onChange={(v) => set({ drinking: v })} />
      <Select label={t('Smoking')} options={tr(SMOKING)} value={p.smoking ?? null} onChange={(v) => set({ smoking: v })} />
      <Select label={t('Favourite food')} options={tr(CUISINES)} value={p.favourite_food ?? null} onChange={(v) => set({ favourite_food: v })} />
      {western ? income : null}
      {western ? <Toggle label={t('Show my income')} hint={t('Only ever shown as a range')} checked={Boolean(p.show_income)} onChange={(v) => set({ show_income: v })} /> : null}
      <Field label={t('Interests')} hint={t('Separate them with commas. Up to 10.')}><Input value={interestText} onChangeText={(v) => { setInterestText(v); setDone(false); }} placeholder={t('Trekking, indie music, cricket')} /></Field>
      {interests.length ? <ChipList items={interests} /> : null}
      <Field label={t('Anything else you would like people to know')} hint={t('{0} of 300 characters', [String(p.other_info ?? '').length])}><Input multiline {...text('other_info', 300)} placeholder={t('Pets, travel plans, what a good weekend looks like.')} /></Field>

      {background ? (western ? <Fold title={t('Background and family')}>{familyFields}</Fold> : <><Heading>{t('Background and family')}</Heading>{familyFields}</>) : null}

      <Toggle label={t('Show when I am online')} hint={t('Only your matches see it. If you turn it off, you also stop seeing when they are online.')} checked={p.show_online ?? true} onChange={(v) => set({ show_online: v })} />

      <Heading>{western ? t('From your chart') : t('From your kundli')}</Heading>
      {western && signs.data?.sun_sign ? (
        <ChipList items={[signs.data.rising_sign ? t('{0} rising', [t(SIGNS[signs.data.rising_sign - 1])]) : '', t('Sun in {0}', [t(SIGNS[signs.data.sun_sign - 1])]), t('Moon in {0}', [t(SIGNS[signs.data.moon_sign - 1])])].filter(Boolean)} />
      ) : facts.data?.moon ? (
        <ChipList items={[facts.data.lagna ? t('{0} rising', [t(facts.data.lagna)]) : '', t('Moon in {0}', [t(facts.data.moon)]), t('{0} star', [t(facts.data.star)])].filter(Boolean)} />
      ) : (
        <><Hint>{t('Your signs appear here once your chart has been drawn.')}</Hint><Button kind="link" label={t('Open my chart')} onPress={() => nav.go(`/charts/${self.id}`)} /></>
      )}
      <Hint>{t('Others see these signs and your age. Your date, time and place of birth are never shown.')}</Hint>

      {error ? <ErrorText>{error}</ErrorText> : null}
      {done ? <Notice>{t('Saved.')}</Notice> : null}
      <Hint>{t('By saving, you agree that what you add here, including who you are interested in and any religion or community you choose to show, is stored and shown to other signed-in members, as the Privacy Policy describes.')}</Hint>
      <Button kind="link" label={t('Privacy')} onPress={() => { Linking.openURL(`${SITE_URL}/privacy`); }} />
      <Button label={t('Save my profile')} onPress={save} busy={busy} />
      {exists ? <Button kind="outline" label={t('Who I want to meet')} onPress={() => nav.go('/me/preferences')} /> : null}
    </>
  );
}

/** The profile other people will see: photos, details, background and family. */
export default function Me() {
  const t = useT();
  const { session } = useAuth();
  const { self } = useAccount();
  const userId = session?.user.id ?? null;
  const { data, error } = useMeetProfile(userId);
  const scroll = useRef<ScrollRef>(null);
  return (
    <Screen scrollRef={scroll}>
      <Back label={t('Profile')} to="/profile" />
      {!self || !userId ? <Loading label={t('Loading your profile…')} />
        : ageOn(self.birth_date) < 18 ? <><Title>{t('Vibe match is for adults')}</Title><Body>{t('You need to be 18 or older to make a profile here. Your chart and readings are still yours to use.')}</Body></>
          : error ? <ErrorText>{t(error)}</ErrorText>
            : !data ? <Loading label={t('Loading your profile…')} />
              : <MeForm key={userId} userId={userId} self={self} saved={data.profile} photos={data.photos} cacheKey={`meet:${userId}`} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1 },
  bar: { height: 8, borderRadius: 4, backgroundColor: Colors.raised, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: Colors.accent },
});
