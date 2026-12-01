import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { useSystem, type System } from '@/lib/system';
import { PLANET_GLYPHS, SIGNS, dms, formatDate } from '@/shared/web/src/lib/format.js';
import { ASPECT_MEANINGS, HOUSE_MEANINGS, HOUSE_NAMES, PLANET_MEANINGS, SIGN_STYLES } from '@/shared/web/src/lib/kundli.js';

import { HousePills, Kundli, Note } from './kundli';
import { Body, Fold, Heading, Hint, Notice, Pills, Strong, Tag } from './ui';
import { WesternWheel } from './western-wheel';

/** A few facts side by side: a small label over its value. */
export function Facts({ items }: { items: [string, string][] }) {
  return (
    <View style={styles.facts}>
      {items.map(([label, value]) => <View key={label} style={styles.fact}><Text style={styles.factLabel}>{label}</Text><Text style={styles.factValue}>{value}</Text></View>)}
    </View>
  );
}

function Dasha({ dasha }: { dasha: any }) {
  const t = useT();
  const now = Date.now();
  const current = dasha.mahadashas.find((m: any) => Date.parse(m.start) <= now && now < Date.parse(m.end));
  const [open, setOpen] = useState<string | null>(current?.lord ?? null);
  const month = (iso: string) => (formatDate as (iso: string, opts: object) => string)(iso, { month: 'short', year: 'numeric' });
  return (
    <>
      <Hint>{t('Counted from the Moon in {0} at birth. Choose a period to see its sub-periods.', [t(dasha.moonNakshatra)])}</Hint>
      {dasha.mahadashas.map((m: any) => {
        const isOpen = open === m.lord;
        return (
          <View key={m.lord} style={[styles.period, m === current && styles.periodNow]}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => setOpen(isOpen ? null : m.lord)} style={styles.periodRow}>
              <Text style={styles.periodLord}>{t(m.lord)}</Text>
              <Text style={styles.periodDates}>{month(m.start)} {t('to')} {month(m.end)}</Text>
              {m === current ? <Tag label={t('Now')} kind="focus" /> : null}
            </Pressable>
            {isOpen ? m.antardashas.map((a: any) => {
              const subNow = Date.parse(a.start) <= now && now < Date.parse(a.end);
              return (
                <View key={a.lord} style={styles.sub}>
                  <Text style={[styles.subText, subNow && styles.subNow]}>{t(m.lord)} / {t(a.lord)}{subNow ? ` · ${t('Now')}` : ''}</Text>
                  <Text style={styles.periodDates}>{month(a.start)} {t('to')} {month(a.end)}</Text>
                </View>
              );
            }) : null}
          </View>
        );
      })}
    </>
  );
}

function VedicPanel({ chart, whose }: { chart: any; whose: 'your' | 'their' | null }) {
  const t = useT();
  const v = chart.vedic;
  // The chart and the list are linked: choosing a house marks its grahas in the list, and choosing a
  // graha in the list selects its house in the chart.
  const [inHouse, setInHouse] = useState<string[]>([]);
  const [focusPlanet, setFocusPlanet] = useState<{ name: string; t: number } | null>(null);
  return (
    <View style={styles.stack}>
      <Kundli vedic={v} whose={whose} onSelect={(sel) => setInHouse(sel.planets)} focusPlanet={focusPlanet} />
      <Facts items={[
        [t('Rising sign (lagna)'), v.lagna ? `${t(v.lagna.rashi)} ${dms(v.lagna.degreeInRashi)}` : t('Needs a birth time')],
        [t('Moon sign'), t(v.moonSign)],
        [t('Birth star (nakshatra)'), t(v.dasha.moonNakshatra)],
        [t('Ayanamsa'), `${t(v.ayanamsa.name)} ${dms(v.ayanamsa.value)}`],
      ]} />
      <Fold title={t('Where every graha sits (for astrologers)')}>
        {v.planets.map((p: any) => (
          <Pressable key={p.name} accessibilityRole="button" onPress={() => setFocusPlanet({ name: p.name, t: Date.now() })} style={[styles.item, inHouse.includes(p.name) && styles.itemOn]}>
            <Text style={styles.itemTitle}>{t(p.name)}{p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu' ? <Text style={styles.retro}> R</Text> : null} · {t(p.rashi)} {dms(p.degreeInRashi)}</Text>
            <Hint>{t('{0}, pada {1}', [t(p.nakshatra), p.pada])} · {t('House')} {p.house ?? '–'} · {t('Navamsa')} {t(p.navamsaRashi)}</Hint>
          </Pressable>
        ))}
        <Hint>{t('Choose a graha to find it in the chart.')}</Hint>
      </Fold>
      <Fold title={t('The periods of life (dasha timeline)')}><Dasha dasha={v.dasha} /></Fold>
    </View>
  );
}

function WesternPanel({ chart, whose }: { chart: any; whose: 'your' | 'their' | null }) {
  const t = useT();
  const w = chart.western;
  // The wheel, the house panel and the list are linked: choosing a house marks its planets in the
  // list, and choosing a planet in the list opens its house.
  const [house, setHouse] = useState(1);
  const sign = (name: string) => w.planets.find((p: any) => p.name === name).sign;
  const current = w.houses?.find((h: any) => h.house === house) ?? null;
  const here = current ? w.planets.filter((p: any) => p.house === house) : [];
  const cuspSign = current ? Math.floor((((current.cusp % 360) + 360) % 360) / 30) : 0;
  return (
    <View style={styles.stack}>
      <Facts items={[
        [t('Sun sign'), t(sign('Sun'))],
        [t('Moon sign'), t(sign('Moon'))],
        [t('Ascendant'), w.ascendant ? `${t(w.ascendant.sign)} ${dms(w.ascendant.degreeInSign)}` : t('Needs a birth time')],
        [t('Midheaven'), w.midheaven ? `${t(w.midheaven.sign)} ${dms(w.midheaven.degreeInSign)}` : t('Needs a birth time')],
      ]} />
      <WesternWheel western={w} selected={current ? house : null} onSelect={current ? setHouse : undefined} />
      {current ? (
        <View style={styles.reader}>
          <HousePills selected={house} onSelect={setHouse} label={t('Houses')} />
          <View style={styles.panel}>
            <Text accessibilityRole="header" style={styles.houseName}>{t(HOUSE_NAMES[house - 1])}</Text>
            <Hint>{t('This house starts in {0}: {1}.', [t(SIGNS[cuspSign]), t(SIGN_STYLES[cuspSign])])}</Hint>
            <Note label={t('What this house is about')}><Strong>{t(HOUSE_MEANINGS[house - 1].about)}</Strong></Note>
            <Note label={whose === 'your' ? t('In your chart') : t('In this chart')}>
              {here.length ? here.map((p: any) => (
                <Body key={p.name}>
                  <Strong>{t('{0} in {1}', [t(p.name), t(p.sign)])}</Strong>{p.retrograde ? <Text style={styles.retro}> {t('retrograde')}</Text> : null}
                  <Text style={styles.muted}>: {t(PLANET_MEANINGS[p.name as keyof typeof PLANET_MEANINGS])}</Text>
                </Body>
              )) : <Body>{t('No planets sit here. That is common: the sign it starts in sets its style.')}</Body>}
            </Note>
          </View>
        </View>
      ) : null}
      <Heading>{t('Planet positions')}</Heading>
      <View style={styles.list}>
        {w.planets.map((p: any) => (
          <Pressable key={p.name} accessibilityRole="button" disabled={!p.house} onPress={() => setHouse(p.house)} style={[styles.item, current && p.house === house && styles.itemOn]}>
            <Text style={styles.itemTitle}>
              {p.name === 'Sun' ? '' : <Text style={styles.glyph}>{`${PLANET_GLYPHS[p.name as keyof typeof PLANET_GLYPHS]}︎ `}</Text>}
              {t(p.name)}{p.retrograde ? <Text style={styles.retro}> R</Text> : null} · {t(p.sign)} {dms(p.degreeInSign)}{p.house ? ` · ${t('House')} ${p.house}` : ''}
            </Text>
            <Hint>{t('Stands for {0}. Here it acts in a way that is {1}.', [t(PLANET_MEANINGS[p.name as keyof typeof PLANET_MEANINGS]), t(SIGN_STYLES[p.signIndex - 1])])}</Hint>
          </Pressable>
        ))}
      </View>
      {current ? <Hint>{t('Choose a planet to open its house on the wheel.')}</Hint> : null}
      <Heading>{t('Aspects')}</Heading>
      <Hint>{t('An aspect is the angle between two planets. It shows how the two get along.')}</Hint>
      {w.aspects.length === 0 ? <Hint>{t('No major aspects within orb.')}</Hint> : (
        <View style={styles.list}>
          {w.aspects.map((a: any) => (
            <View key={`${a.a}-${a.b}`} style={styles.item}>
              <Text style={styles.itemTitle}>{t(a.a)} <Text style={styles.aspect}>{t(a.type)}</Text> {t(a.b)}</Text>
              <Hint>{t(ASPECT_MEANINGS[a.type as keyof typeof ASPECT_MEANINGS])} · {t('orb')} {dms(a.orb)}</Hint>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/** One calculated chart in both systems. `whose` lets the house reading speak about the person's current period. */
export function ChartView({ chart, whose = null }: { chart: any; whose?: 'your' | 'their' | null }) {
  const t = useT();
  const [system, setSystem] = useSystem();
  const options: readonly (readonly [System, string])[] = system === 'vedic' ? [['vedic', t('Vedic')], ['western', t('Western')]] : [['western', t('Western')], ['vedic', t('Vedic')]];
  return (
    <View style={styles.stack}>
      <Pills label={t('Astrology system')} options={options} value={system} onChange={setSystem} />
      {chart.notes?.map((n: string) => <Notice key={n}>{n}</Notice>)}
      {system === 'vedic' ? <VedicPanel chart={chart} whose={whose} /> : <WesternPanel chart={chart} whose={whose} />}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.three },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  fact: { flexGrow: 1, flexBasis: '45%', backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  factLabel: { fontFamily: Fonts.text, fontSize: 13, color: Colors.muted },
  factValue: { fontFamily: Fonts.textBold, fontSize: 16, color: Colors.ink },
  reader: { gap: Spacing.two },
  panel: { backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, padding: Spacing.three, gap: Spacing.two },
  houseName: { fontFamily: Fonts.display, fontSize: 21, color: Colors.ink },
  list: { gap: Spacing.two },
  item: { backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 2 },
  itemOn: { backgroundColor: Colors.raised, borderColor: Colors.accent },
  itemTitle: { fontFamily: Fonts.textBold, fontSize: 16, lineHeight: 23, color: Colors.ink },
  glyph: { fontFamily: Fonts.symbols, color: Colors.accentText },
  retro: { color: Colors.warn, fontFamily: Fonts.textMedium },
  muted: { color: Colors.muted },
  aspect: { fontFamily: Fonts.text, color: Colors.accentText },
  period: { borderWidth: 1, borderColor: Colors.line, borderRadius: 14, backgroundColor: Colors.surface, overflow: 'hidden' },
  periodNow: { borderColor: Colors.accent },
  periodRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  periodLord: { fontFamily: Fonts.textBold, fontSize: 16, color: Colors.ink, minWidth: 76 },
  periodDates: { fontFamily: Fonts.text, fontSize: 14, color: Colors.muted },
  sub: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line },
  subText: { fontFamily: Fonts.text, fontSize: 15, color: Colors.ink },
  subNow: { fontFamily: Fonts.textBold, color: Colors.accentText },
});
