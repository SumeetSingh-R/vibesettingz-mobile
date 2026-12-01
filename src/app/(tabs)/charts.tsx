import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Facts } from '@/components/chart-view';
import { Body, Button, Card, Confirm, ErrorText, Hint, Loading, Row, Screen, Strong, Tag, Title } from '@/components/ui';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { forget, useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { useNav } from '@/lib/nav';
import { supabase } from '@/lib/supabase';
import { formatBirth } from '@/shared/web/src/lib/format.js';

/** The signed-in person's saved birth profiles, their own first. */
export function useProfiles() {
  const t = useT();
  const { data: profiles, error, refresh } = useRemembered<any[]>('profiles', async () => {
    const { data, error: err } = await supabase.from('birth_profiles')
      .select('id, name, relation, birth_date, birth_time, time_unknown, place_name, is_self')
      .order('is_self', { ascending: false }).order('created_at', { ascending: true });
    if (err) throw new Error(t('Your charts could not be loaded. Refresh the page to try again.'));
    return data ?? [];
  }, { maxAge: 30 * 1000 });
  return { profiles, error, reload: refresh };
}
/** Rising sign, Moon sign and birth star for charts that have already been drawn. */
function useChartFacts(profiles: any[] | null) {
  const { data } = useRemembered<Record<string, any>>(profiles?.length ? `chartFacts:${profiles.map((p) => p.id).join(',')}` : null, async () => {
    const { data: rows } = await supabase.from('charts')
      .select('birth_profile_id, lagna:data->vedic->lagna->>rashi, moon:data->vedic->>moonSign, star:data->vedic->dasha->>moonNakshatra')
      .eq('system', 'vedic');
    return Object.fromEntries(((rows ?? []) as any[]).map((r) => [r.birth_profile_id, r]));
  }, { maxAge: 60 * 1000 });
  return data ?? {};
}

export default function Charts() {
  const t = useT();
  const nav = useNav();
  const { profiles, error, reload } = useProfiles();
  const facts = useChartFacts(profiles);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function remove(id: string) {
    setActionError(null);
    const { error: err } = await supabase.from('birth_profiles').delete().eq('id', id);
    if (err) setActionError(t('That chart could not be deleted. Try again.'));
    setConfirming(null);
    forget('profiles', 'chartFacts', `chart:${id}`, `reading:${id}`, `chat:${id}`, `today:${id}`, 'match:');
    reload();
  }

  return (
    <Screen tabs>
      <Title>{t('My charts')}</Title>
      <Hint>{t('Your own chart comes from your profile. Add family and friends to read or match their charts.')}</Hint>
      <Button label={t('Add a person')} onPress={() => nav.go('/charts/new')} />
      {error ? <ErrorText>{t(error)}</ErrorText> : null}
      {actionError ? <ErrorText>{actionError}</ErrorText> : null}
      {!profiles && !error ? <Loading label={t('Loading your charts…')} /> : null}
      {profiles?.map((p) => {
        const f = facts[p.id];
        return (
          <Card key={p.id}>
            <View style={styles.head}>
              <Pressable accessibilityRole="link" onPress={() => nav.go(`/charts/${p.id}`)} style={styles.grow}>
                <Text style={styles.name}>{p.name}</Text>
                <Hint>{formatBirth(p, t)}, {p.place_name}</Hint>
              </Pressable>
              {p.is_self ? <Tag label={t('You')} kind="you" /> : p.relation ? <Tag label={p.relation} /> : null}
            </View>
            <Facts items={[
              [t('Rising sign'), f ? (f.lagna ? t(f.lagna) : t('Not known')) : '…'],
              [t('Moon sign'), f?.moon ? t(f.moon) : '…'],
              [t('Birth star'), f?.star ? t(f.star) : '…'],
            ]} />
            {confirming === p.id ? (
              <Confirm question={t('Delete this chart?')} yes={t('Delete it')} no={t('Keep it')} onYes={() => remove(p.id)} onNo={() => setConfirming(null)} />
            ) : (
              <Row style={styles.actions}>
                <Button small kind="soft" label={t('Read this chart')} onPress={() => nav.go(`/charts/${p.id}`)} />
                {p.is_self
                  ? <Button kind="link" label={t('Edit in my profile')} onPress={() => nav.go('/profile')} />
                  : <Button kind="link" label={t('Delete')} onPress={() => setConfirming(p.id)} />}
              </Row>
            )}
          </Card>
        );
      })}
      {profiles && profiles.length >= 2 ? (
        <Pressable accessibilityRole="link" onPress={() => nav.go('/chart-match')}>
          <Card><Strong>{t('Match two charts')}</Strong><Body>{t('See how two people fit, test by test')}</Body></Card>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  grow: { flex: 1 },
  name: { fontFamily: Fonts.display, fontSize: 21, color: Colors.ink },
  actions: { justifyContent: 'space-between' },
});
