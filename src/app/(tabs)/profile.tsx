import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { BirthForm, type BirthValues } from '@/components/birth-form';
import { Dialog, Select } from '@/components/form';
import { Body, Button, Card, Check, ErrorText, Field, Heading, Hint, Loading, Notice, Pills, Row, Screen, Strong, Title } from '@/components/ui';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { toFormValues, toRow } from '@/lib/birth';
import { forget } from '@/lib/cache';
import { SITE_URL } from '@/lib/config';
import { APP_LANGUAGES, useLanguage, useT } from '@/lib/i18n';
import { useNav } from '@/lib/nav';
import { deleteAccount } from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import { useSystem, type System } from '@/lib/system';

/** Asks once, plainly, then deletes the signed-in person's account and everything in it. */
function DeleteAccount({ onCancel }: { onCancel: () => void }) {
  const t = useT();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    setBusy(true); setError(null);
    try { await deleteAccount('delete_my_account', {}); } catch (err) {
      setError((err as Error).message === 'delete:last_owner'
        ? t('You are the only owner of the admin portal. Add another owner there first, then delete your account.')
        : t('Your account could not be deleted. Try again.'));
      setBusy(false);
      return;
    }
    await supabase.auth.signOut({ scope: 'local' }); // the account is gone; this only clears this phone
  }
  return (
    <Dialog visible onClose={onCancel}>
      <Heading>{t('Delete your account?')}</Heading>
      <Body>{t('This removes, for good:')}</Body>
      <Body>• {t('Your birth details, charts, readings and questions')}{'\n'}• {t('Your Vibe match profile, photos, likes and matches')}{'\n'}• {t('Your chats, for you and for the people you chatted with')}</Body>
      <Check checked={sure} onChange={setSure} label={t('I understand this cannot be undone')} />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Button kind="danger" label={t('Delete my account')} onPress={run} disabled={!sure} busy={busy} />
      <Button kind="link" label={t('Keep my account')} onPress={onCancel} />
    </Dialog>
  );
}

function LinkCard({ title, hint, onPress }: { title: string; hint: string; onPress: () => void }) {
  return <Pressable accessibilityRole="link" onPress={onPress}><Card><Strong>{title}</Strong><Hint>{hint}</Hint></Card></Pressable>;
}

/** The person's own details. Saved once here, they feed Today, the chart, matching and questions. */
export default function Profile() {
  const t = useT();
  const nav = useNav();
  const { session } = useAuth();
  const { self, reload } = useAccount();
  const [language, setLanguage] = useLanguage();
  const [system, setSystem] = useSystem();
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!self) return <Screen tabs><Loading label={t('Loading your profile…')} /></Screen>;

  async function save(values: BirthValues) {
    setSaved(false);
    const { error } = await supabase.from('birth_profiles').update(toRow(values)).eq('id', self!.id);
    if (error) throw new Error(t('Your changes could not be saved. Check the details and try again.'));
    forget('profiles', 'chartFacts', `chart:${self!.id}`, `reading:${self!.id}`, `today:${self!.id}`, 'match:', 'meetKeys:', 'ownKeys:', 'ownSigns:', 'discover:');
    await reload();
    setSaved(true);
  }
  const page = (path: string) => () => { Linking.openURL(`${SITE_URL}${path}`); };
  const systems: readonly (readonly [System, string])[] = system === 'vedic' ? [['vedic', t('Vedic')], ['western', t('Western')]] : [['western', t('Western')], ['vedic', t('Vedic')]];
  return (
    <Screen tabs>
      <View style={styles.head}>
        <View style={styles.avatar}><Text style={styles.letter}>{self.name.trim().charAt(0).toUpperCase()}</Text></View>
        <View style={styles.grow}><Title>{self.name}</Title><Hint>{session?.user.email}</Hint></View>
      </View>
      <Notice>{t('Saved once, used everywhere: your chart, your daily reading, matching and your questions all read from this profile.')}</Notice>
      <LinkCard title={t('Vibe match')} hint={t('Add photos and details to the profile other people will see')} onPress={() => nav.go('/me')} />
      <LinkCard title={t('Family mode')} hint={t('Invite a parent to look for matches with you')} onPress={() => nav.go('/family')} />
      <LinkCard title={t('Vibe check with someone you know')} hint={t('Send a link and compare your charts')} onPress={() => nav.go('/invite')} />

      <Heading>{t('Your birth details')}</Heading>
      <BirthForm key={`${self.id}:${self.birth_date}:${self.birth_time}:${self.place_name}`} kind="self" initial={toFormValues(self)} submitLabel={t('Save changes')} onSubmit={save}>
        <Hint>{t('Your birth details are private to your account and are used only to draw your chart.')}</Hint>
        {saved ? <Notice>{t('Saved. Your chart and readings are up to date.')}</Notice> : null}
      </BirthForm>

      <Select label={t('Language for readings and answers')} empty={false} options={APP_LANGUAGES.map((l) => [l.code, l.native] as const)} value={language} onChange={(code) => { if (code) setLanguage(code); }} />
      <Field label={t('Astrology system')} hint={t('Western or Vedic first: switch at any time. Your charts, horoscope and vibe score follow.')}>
        <Pills label={t('Astrology system')} options={systems} value={system} onChange={setSystem} />
      </Field>

      <Row>
        <Button kind="link" label={t('About')} onPress={page('/about')} />
        <Button kind="link" label={t('Terms')} onPress={page('/terms')} />
        <Button kind="link" label={t('Privacy')} onPress={page('/privacy')} />
      </Row>
      <Button kind="outline" label={t('Sign out')} onPress={() => { supabase.auth.signOut(); }} />
      <Hint>{t('You can delete your account and everything in it at any time.')}</Hint>
      <Button kind="link" label={t('Delete my account')} onPress={() => setDeleting(true)} />
      {deleting ? <DeleteAccount onCancel={() => setDeleting(false)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1 },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.raised },
  letter: { fontFamily: Fonts.display, fontSize: 30, color: Colors.accentText },
});
