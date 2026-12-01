import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BirthForm, type BirthValues } from '@/components/birth-form';
import { Body, Button, Card, ErrorText, Hint, Screen, Strong, Title } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { toRow, whenBorn } from '@/lib/birth';
import { useT } from '@/lib/i18n';
import { read, write } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

/** The last step of joining: when and where the member was born. Asked once and saved to their account. */
export default function Welcome() {
  const t = useT();
  const { session } = useAuth();
  const { reload } = useAccount();
  const meta = (session?.user.user_metadata ?? {}) as { full_name?: string; name?: string };
  // A chart drawn before joining fills the form in, so nothing is typed twice.
  const [drawn] = useState<Partial<BirthValues>>(() => { try { return JSON.parse(read('pending.birth') || 'null') ?? {}; } catch { return {}; } });
  // Someone who saved their own chart before profiles existed can simply point to it.
  const [saved, setSaved] = useState<any[]>([]);
  const [pickError, setPickError] = useState<string | null>(null);
  useEffect(() => {
    supabase.from('birth_profiles').select('id, name, birth_date, birth_time, time_unknown, place_name').order('created_at').then(({ data }) => setSaved(data ?? []));
  }, []);

  async function choose(id: string) {
    setPickError(null);
    const { error } = await supabase.from('birth_profiles').update({ is_self: true }).eq('id', id);
    if (error) { setPickError(t('That could not be saved. Try again.')); return; }
    await reload();
  }
  async function save(values: BirthValues) {
    const { error } = await supabase.from('birth_profiles').insert({ user_id: session!.user.id, ...toRow(values), is_self: true });
    if (error) throw new Error(t('Your profile could not be saved. Check the details and try again.'));
    write('pending.birth', '');
    await reload(); // with their details saved, the app moves on to their day by itself
  }

  return (
    <Screen>
      <Hint>{t('Last step')}</Hint>
      <Title>{t("Let's set up your profile")}</Title>
      <Body>{t('Tell us when and where you were born. We ask once, save it to your profile, and use it for your chart, your daily reading and your questions.')}</Body>
      {saved.length ? (
        <Card>
          <Body><Strong>{t('Already saved your own chart?')}</Strong> {t("Choose it and you're done.")}</Body>
          {pickError ? <ErrorText>{pickError}</ErrorText> : null}
          {saved.map((p) => (
            <View key={p.id} style={{ gap: 4 }}>
              <Strong>{p.name}</Strong>
              <Hint>{whenBorn(p, t)}, {p.place_name}</Hint>
              <Button kind="outline" label={t('This is me')} onPress={() => choose(p.id)} />
            </View>
          ))}
        </Card>
      ) : null}
      <BirthForm kind="self" initial={{ ...drawn, name: meta.full_name ?? meta.name ?? '' }} submitLabel={t('Save and see my day')} onSubmit={save}>
        <Hint>{t('Your birth details are private to your account and are used only to draw your chart.')}</Hint>
      </BirthForm>
      <Button kind="link" label={t('Sign out')} onPress={() => { supabase.auth.signOut(); }} />
    </Screen>
  );
}
