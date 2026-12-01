import { BirthForm, type BirthValues } from '@/components/birth-form';
import { Back, Body, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { toRow } from '@/lib/birth';
import { forget } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { useNav } from '@/lib/nav';
import { supabase } from '@/lib/supabase';

/** Add someone whose chart the member wants to read or match with their own. */
export default function NewChart() {
  const t = useT();
  const nav = useNav();
  const { session } = useAuth();
  async function save(values: BirthValues) {
    const { data, error } = await supabase.from('birth_profiles').insert({ user_id: session!.user.id, ...toRow(values), relation: values.relation || null }).select('id').single();
    if (error) throw new Error(t('These birth details could not be saved. Check them and try again.'));
    forget('profiles', 'chartFacts');
    nav.replace(`/charts/${(data as { id: string }).id}`);
  }
  return (
    <Screen>
      <Back label={t('My charts')} to="/charts" />
      <Title>{t('Add a person')}</Title>
      <Body>{t('Add someone whose chart you want to read or match with yours. The time of birth matters most; if nobody knows it, tick the box and the chart is still drawn.')}</Body>
      <BirthForm kind="person" submitLabel={t('Save and draw their chart')} onSubmit={save} />
    </Screen>
  );
}
