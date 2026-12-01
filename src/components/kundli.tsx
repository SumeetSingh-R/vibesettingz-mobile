import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText, TSpan } from 'react-native-svg';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { RASHIS, SIGNS, SIGN_GLYPHS, dms } from '@/shared/web/src/lib/format.js';
import { GRAHA_MEANINGS, HOUSE_MEANINGS, HOUSE_NAMES, HOUSE_SHAPES, VIEW_LABELS, availableViews, buildKundli, periodAt, readHouse } from '@/shared/web/src/lib/kundli.js';

import { Body, Hint, Pills, Strong, Tag } from './ui';

const VIEW_NOTES: Record<string, string> = {
  moon: 'The Moon chart counts the houses from the Moon sign. Astrologers read it beside the birth chart, especially for the mind, feelings and daily life.',
  navamsa: 'The Navamsa divides each sign into nine parts. It is read for marriage and for how strong each graha really is.',
};
// Text in the drawing is placed by its middle: this much of the letter height sits below that line.
const MID = 0.35;

/** Twelve round buttons, one per house, shared by both kinds of chart. */
export function HousePills({ selected, onSelect, label }: { selected: number; onSelect: (house: number) => void; label: string }) {
  return (
    <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
        <Pressable key={n} accessibilityRole="radio" accessibilityState={{ selected: n === selected }} accessibilityLabel={String(n)} onPress={() => onSelect(n)} style={[styles.pill, n === selected && styles.pillOn]}>
          <Text style={[styles.pillText, n === selected && styles.pillTextOn]}>{n}</Text>
        </Pressable>
      ))}
    </View>
  );
}
/** One titled block inside a house reading. */
export function Note({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={styles.note}><Text style={styles.noteLabel}>{label}</Text>{children}</View>;
}

type Props = {
  vedic: any;
  whose?: 'your' | 'their' | null;
  onSelect?: (selection: { house: number; sign: number; planets: string[] }) => void;
  focusPlanet?: { name: string; t: number } | null;
};

/**
 * The North Indian kundli. Tap a house, or its number, to read what it stands for, what sits there and,
 * in a person's own chart, how it looks for them right now.
 */
export function Kundli({ vedic, whose = null, onSelect, focusPlanet }: Props) {
  const t = useT();
  const options: string[] = availableViews(vedic);
  const [view, setView] = useState(options[0]);
  const [selected, setSelected] = useState(1);
  const onSelectRef = useRef(onSelect); onSelectRef.current = onSelect;
  const houses: any[] = useMemo(() => buildKundli(vedic, view), [vedic, view]);
  const current = houses[selected - 1];
  const period = useMemo(() => (whose && view !== 'navamsa' ? periodAt(vedic.dasha) : null), [whose, view, vedic]);
  const reading = useMemo(() => readHouse(houses, selected, period, whose ?? 'your', t), [houses, selected, period, whose, t]);

  useEffect(() => { onSelectRef.current?.({ house: current.house, sign: current.sign, planets: current.planets.map((p: any) => p.name) }); }, [current]);
  useEffect(() => {
    if (!focusPlanet) return;
    const hit = houses.find((h) => h.planets.some((p: any) => p.name === focusPlanet.name));
    if (hit) setSelected(hit.house);
    // only when a graha is chosen in the list, not when the view changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusPlanet]);

  const meaning = HOUSE_MEANINGS[current.house - 1];
  const caption = view === 'lagna' ? t('House 1 is the top-centre diamond, and the houses run anticlockwise from it. The symbol in each house is its sign.')
    : view === 'moon' ? (vedic.lagna ? t("Drawn from the Moon sign: the Moon's sign is house 1.") : t('The birth time is not known, so the chart is drawn from the Moon sign.'))
      : t('The ninth-division chart.');

  return (
    <View style={styles.wrap}>
      {options.length > 1 ? <Pills label={t('Chart view')} options={options.map((key) => [key, t(VIEW_LABELS[key as keyof typeof VIEW_LABELS])] as const)} value={view} onChange={setView} /> : null}
      <View style={styles.figure}>
        <Svg viewBox="0 0 400 400" style={styles.svg} accessibilityLabel={t('Vedic birth chart (kundli)')}>
          <Rect x={0} y={0} width={400} height={400} fill={Colors.surface} />
          {houses.map((h, i) => <Path key={h.house} d={HOUSE_SHAPES[i].d} fill={h.house === selected ? Colors.tint : Colors.surface} onPress={() => setSelected(h.house)} />)}
          <G fill="none" stroke={Colors.accent} strokeWidth={2.5} pointerEvents="none">
            <Rect x={1.5} y={1.5} width={397} height={397} />
            <Path d="M0 0L400 400" /><Path d="M400 0L0 400" /><Path d="M200 0L400 200L200 400L0 200Z" />
          </G>
          {houses.map((h, i) => {
            const pos = HOUSE_SHAPES[i];
            const side = pos.perLine === 1;
            const per = side ? (h.planets.length > 3 ? 2 : 1) : 3;
            const lines: any[][] = [];
            for (let k = 0; k < h.planets.length; k += per) lines.push(h.planets.slice(k, k + per));
            const startY = pos.p[1] - ((lines.length - 1) * 17) / 2;
            // The house number sits a little way from the sign symbol, towards the middle of the house.
            const reach = Math.hypot(pos.p[0] - pos.s[0], pos.p[1] - pos.s[1]);
            const nx = pos.s[0] + ((pos.p[0] - pos.s[0]) / reach) * 20;
            const ny = pos.s[1] + ((pos.p[1] - pos.s[1]) / reach) * 20;
            return (
              <G key={h.house} pointerEvents="none">
                <SvgText x={pos.s[0]} y={pos.s[1] + 17 * MID} textAnchor="middle" fontFamily={Fonts.symbols} fontSize={17} fill={Colors.accentText}>{SIGN_GLYPHS[h.sign - 1]}</SvgText>
                {h.house === selected ? (
                  <G>
                    <Circle cx={nx} cy={ny} r={8} fill={Colors.accent} />
                    <SvgText x={nx} y={ny + 10 * MID} textAnchor="middle" fontFamily={Fonts.textBold} fontSize={10} fill="#fff">{h.house}</SvgText>
                  </G>
                ) : null}
                {lines.map((line, li) => (
                  <SvgText key={li} x={pos.p[0] - (side && per === 2 ? 4 : 0)} y={startY + li * 17 + 15 * MID} textAnchor="middle" fontFamily={Fonts.textBold} fontSize={15} fill={Colors.ink}>
                    {line.map((p, pi) => (
                      <TSpan key={p.abbr} dx={pi ? 7 : 0}>{p.abbr}{p.retro ? <TSpan fill={Colors.warn} fontSize={10}>R</TSpan> : null}</TSpan>
                    ))}
                  </SvgText>
                ))}
              </G>
            );
          })}
        </Svg>
        <Hint>{caption}</Hint>
      </View>
      <View style={styles.reader}>
        <Strong>{t('Tap any house in the chart, or pick its number')}</Strong>
        <Hint>{t('Each house is one area of life.')}</Hint>
        <HousePills selected={selected} onSelect={setSelected} label={t('Houses')} />
        <View style={styles.panel}>
          <View style={styles.head}>
            <Text accessibilityRole="header" style={styles.houseName}>{t(HOUSE_NAMES[current.house - 1])}</Text>
            <Tag label={t(reading.status)} kind={reading.status === 'In focus now' ? 'focus' : 'plain'} />
          </View>
          <Hint>{t(RASHIS[current.sign - 1])} ({t(SIGNS[current.sign - 1])})</Hint>
          <Note label={t('What this house is about')}><Strong>{t(meaning.about)}</Strong></Note>
          <Note label={whose === 'your' ? t('In your chart') : t('In this chart')}>
            {current.planets.length ? current.planets.map((p: any) => (
              <Body key={p.name}>
                <Strong>{t(p.name)}</Strong>{p.retro ? <Text style={styles.retro}> {t('retrograde')}</Text> : null}
                {view === 'navamsa' ? '' : `, ${t('{0} in {1}', [dms(p.degreeInRashi), t(p.nakshatra)])}`}
                <Text style={styles.muted}>: {t(GRAHA_MEANINGS[p.name as keyof typeof GRAHA_MEANINGS])}</Text>
              </Body>
            )) : <Body>{t('No grahas sit here, so this house is read through its lord.')}</Body>}
            {reading.lordLine ? <Body>{reading.lordLine}</Body> : null}
            {reading.aspectLine ? <Body>{reading.aspectLine}</Body> : null}
          </Note>
          {reading.nowLine ? <Note label={whose === 'your' ? t('Right now for you') : t('Right now for them')}><Body>{reading.nowLine}</Body></Note> : null}
          {view !== 'lagna' && VIEW_NOTES[view] ? <Hint>{t(VIEW_NOTES[view])}</Hint> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  figure: { gap: Spacing.two },
  svg: { width: '100%', aspectRatio: 1, borderRadius: 6, overflow: 'hidden' },
  reader: { gap: Spacing.two },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface },
  pillOn: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  pillText: { fontFamily: Fonts.textBold, fontSize: 15, color: Colors.ink },
  pillTextOn: { color: '#fff' },
  panel: { backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, padding: Spacing.three, gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  houseName: { fontFamily: Fonts.display, fontSize: 21, color: Colors.ink },
  note: { gap: 4, paddingTop: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line },
  noteLabel: { fontFamily: Fonts.textBold, fontSize: 13, color: Colors.muted },
  retro: { color: Colors.warn, fontFamily: Fonts.textMedium },
  muted: { color: Colors.muted },
});
