import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Facts } from '@/components/chart-view';
import { Ring } from '@/components/face';
import { Select } from '@/components/form';
import { Back, Body, Button, Card, ErrorText, Heading, Hint, Notice, Pills, Screen, Strong, Tag, Title } from '@/components/ui';
import { KOOTA_ABOUT } from '@/components/why';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { api } from '@/lib/api';
import { remember } from '@/lib/cache';
import { useLanguage, useT } from '@/lib/i18n';
import { useNav } from '@/lib/nav';
import { useSystem, type System } from '@/lib/system';
import { dms } from '@/shared/web/src/lib/format.js';

import { useProfiles } from '../(tabs)/charts';

function VedicResult({ result, a, b }: { result: any; a: any; b: any }) {
  const t = useT();
  const [open, setOpen] = useState<string | null>(null);
  const m = result.manglik;
  const marsLine = (name: string, who: any) => {
    const house = who.marsHouseFromLagna ?? who.marsHouseFromMoon;
    return who.basis === 'Lagna'
      ? (who.isManglik ? t('{0}: Manglik (Mars in house {1} from the rising sign).', [name, house]) : t('{0}: not Manglik (Mars in house {1} from the rising sign).', [name, house]))
      : (who.isManglik ? t('{0}: Manglik (Mars in house {1} from the Moon).', [name, house]) : t('{0}: not Manglik (Mars in house {1} from the Moon).', [name, house]));
  };
  return (
    <>
      <Card style={styles.score}>
        <Ring total={result.total} max={result.max} />
        <View style={styles.grow}><Heading>{t(result.band)}</Heading><Body>{t('{0} and {1}. 18 is the traditional pass mark.', [a.name, b.name])}</Body></View>
      </Card>
      <Card>
        <Strong>{t('Doshas')}{result.doshas.length === 0 ? ` · ${t('None')}` : ''}</Strong>
        {result.doshas.length === 0 ? <Hint>{t('No Nadi, Bhakoot or Gana dosha.')}</Hint> : result.doshas.map((d: any) => (
          <View key={d.name} style={styles.dosha}>
            <View style={styles.row}><Strong>{t(d.name)}</Strong><Tag kind={d.cancelled ? 'plain' : 'focus'} label={d.cancelled ? t('Cancelled') : t('Present')} /></View>
            <Body>{t('Present because {0}.', [d.reason])}</Body>
            <Body>{d.cancelled ? `${t('Traditionally treated as cancelled because:')} ${d.cancellations.join('; ')}.` : t('None of the common cancellation rules apply.')}</Body>
          </View>
        ))}
        {result.doshas.length ? <Hint>{t('A cancelled dosha still counts as 0 points in the score. Cancellation rules vary between traditions.')}</Hint> : null}
      </Card>
      <Card><Strong>{t('Manglik check')}</Strong><Body>{m.summary}</Body><Hint>{marsLine(a.name, m.groom)} {marsLine(b.name, m.bride)}</Hint></Card>
      {result.notes.map((n: string) => <Notice key={n}>{n}</Notice>)}
      <Heading>{t('The eight tests')}</Heading>
      <Hint>{t('Choose a test to read what it looks at.')}</Hint>
      {result.kootas.map((k: any) => {
        const isOpen = open === k.name;
        return (
          <Pressable key={k.name} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => setOpen(isOpen ? null : k.name)} style={styles.test}>
            <View style={styles.row}><Strong>{t(k.name)}</Strong><Text style={[styles.points, k.score === 0 && styles.zero]}>{k.score} / {k.max}</Text></View>
            <View style={styles.bar}><View style={[styles.barFill, { width: `${(k.score / k.max) * 100}%` }]} /></View>
            {isOpen ? <Hint>{t(KOOTA_ABOUT[k.name])} {a.name}: {t(k.groom)}. {b.name}: {t(k.bride)}.</Hint> : null}
          </Pressable>
        );
      })}
    </>
  );
}

function WesternResult({ result, a, b }: { result: any; a: any; b: any }) {
  const t = useT();
  return (
    <>
      <Facts items={[[t('harmonious'), String(result.summary.harmonious)], [t('challenging'), String(result.summary.challenging)], [t('blending'), String(result.summary.blending)]]} />
      <Card>
        <Strong>{t('Sun, Moon, Venus and Mars')}</Strong>
        {['Sun', 'Moon', 'Venus', 'Mars'].map((p) => (
          <View key={p} style={styles.planet}>
            <Text style={styles.planetName}>{t(p)}</Text>
            <Hint>{a.name}: {t(result.a[p].sign)} ({t(result.a[p].element)}) · {b.name}: {t(result.b[p].sign)} ({t(result.b[p].element)})</Hint>
          </View>
        ))}
      </Card>
      {result.notes.map((n: string) => <Notice key={n}>{n}</Notice>)}
      <Heading>{t('Links between the two charts')}</Heading>
      <Hint>{t('Closest first.')}</Hint>
      {result.aspects.map((x: any) => (
        <Card key={`${x.a}-${x.b}`}>
          <Body>{t("{0}'s {1}", [a.name, t(x.a)])} <Text style={styles.aspect}>{t(x.type)}</Text> {t("{0}'s {1}", [b.name, t(x.b)])} <Text style={styles.orb}>({t('orb')} {dms(x.orb)})</Text></Body>
          <Tag kind={x.nature === 'challenging' ? 'focus' : 'plain'} label={t(x.nature)} />
        </Card>
      ))}
    </>
  );
}

/** Pick two saved charts and see how they fit: the 36-point kundli match, or Western synastry. */
export default function ChartMatch() {
  const t = useT();
  const nav = useNav();
  const [language] = useLanguage();
  const { profiles, error: loadError } = useProfiles();
  const [system, setSystem] = useSystem();
  const [first, setFirst] = useState<string | null>(null);
  const [second, setSecond] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<any | null>(null);

  async function run() {
    setError(null); setOutcome(null);
    if (!first || !second) { setError(t('Choose two people to match.')); return; }
    if (first === second) { setError(t('Choose two different people.')); return; }
    setBusy(true);
    try {
      const body = system === 'vedic' ? { system, groomProfileId: first, brideProfileId: second } : { system, profileAId: first, profileBId: second };
      const data = await remember<any>(`match:${system}:${first}:${second}:${language}`, () => api('/api/match', { method: 'POST', auth: true, body: { ...body, language } }), { maxAge: 7 * 24 * 3600 * 1000 });
      setOutcome({ system, ...data });
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  const options = (profiles ?? []).map((p) => [p.id as string, `${p.name}${p.is_self ? ` (${t('you')})` : p.relation ? ` (${p.relation})` : ''}`] as const);
  const systems: readonly (readonly [System, string])[] = system === 'vedic' ? [['vedic', t('Vedic, 36 points')], ['western', t('Western synastry')]] : [['western', t('Western synastry')], ['vedic', t('Vedic, 36 points')]];
  return (
    <Screen>
      <Back label={t('My charts')} to="/charts" />
      <Title>{system === 'vedic' ? t('Kundli match') : t('Chart match')}</Title>
      <Body>{t('Pick two people from your charts and see how they fit.')}</Body>
      {loadError ? <ErrorText>{t(loadError)}</ErrorText> : null}
      {profiles && profiles.length < 2 ? (
        <Card><Body>{t('Matching needs two saved charts. You have {0}. Add the other person to match with them.', [profiles.length])}</Body><Button label={t('Add a person')} onPress={() => nav.go('/charts/new')} /></Card>
      ) : null}
      {profiles && profiles.length >= 2 ? (
        <>
          <Pills label={t('Astrology system')} options={systems} value={system} onChange={(next) => { setSystem(next); setOutcome(null); }} />
          <Select label={system === 'vedic' ? t('Groom') : t('First person')} options={options} value={first} onChange={setFirst} />
          <Select label={system === 'vedic' ? t('Bride') : t('Second person')} options={options} value={second} onChange={setSecond} />
          {system === 'vedic' ? <Hint>{t('The traditional method scores some tests differently for the groom and the bride, so the roles matter.')}</Hint> : null}
          {error ? <ErrorText>{t(error)}</ErrorText> : null}
          <Button label={t('Match these two')} onPress={run} busy={busy} />
        </>
      ) : null}
      {outcome?.system === 'vedic' ? <VedicResult result={outcome.result} a={outcome.a} b={outcome.b} /> : null}
      {outcome?.system === 'western' ? <WesternResult result={outcome.result} a={outcome.a} b={outcome.b} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, gap: 2 },
  score: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  dosha: { gap: 2, paddingTop: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line },
  test: { backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, padding: Spacing.three, gap: 6 },
  points: { fontFamily: Fonts.textBold, fontSize: 16, color: Colors.accentText },
  zero: { color: Colors.warn },
  bar: { height: 6, borderRadius: 3, backgroundColor: Colors.raised, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: Colors.accent },
  planet: { paddingTop: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line },
  planetName: { fontFamily: Fonts.textBold, fontSize: 16, color: Colors.ink },
  aspect: { color: Colors.accentText },
  orb: { color: Colors.muted, fontSize: 14 },
});
