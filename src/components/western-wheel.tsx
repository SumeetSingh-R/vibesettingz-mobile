import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { PLANET_GLYPHS, SIGNS, SIGN_GLYPHS } from '@/shared/web/src/lib/format.js';
import { spreadSymbols } from '@/shared/web/src/lib/wheel.js';

import { Hint } from './ui';

const C = 200;
const rad = Math.PI / 180;
const SYMBOL_RING = 128;
const MID = 0.35;
const f = (n: number) => n.toFixed(1);

/** The Western chart wheel. Tap a house to choose it; `selected` marks it for the panel below. */
export function WesternWheel({ western, selected = null, onSelect }: { western: any; selected?: number | null; onSelect?: (house: number) => void }) {
  const t = useT();
  const asc = western.ascendant ? western.ascendant.longitude : 0;
  // The ascendant sits at 9 o'clock and the zodiac runs anticlockwise.
  const point = (lon: number, r: number): [number, number] => { const a = (180 + (lon - asc)) * rad; return [C + r * Math.cos(a), C - r * Math.sin(a)]; };
  const line = (lon: number, r1: number, r2: number) => { const [x1, y1] = point(lon, r1); const [x2, y2] = point(lon, r2); return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`; };
  // One slice of the wheel per house, from its cusp to the next, for choosing and highlighting.
  const span = (h: any) => (((western.houses[h.house % 12].cusp - h.cusp) % 360) + 360) % 360;
  const slice = (h: any) => {
    const end = h.cusp + span(h);
    const [ax, ay] = point(h.cusp, 158); const [bx, by] = point(end, 158);
    const [cx, cy] = point(end, 62); const [dx, dy] = point(h.cusp, 62);
    return `M${f(ax)} ${f(ay)}A158 158 0 0 0 ${f(bx)} ${f(by)}L${f(cx)} ${f(cy)}A62 62 0 0 1 ${f(dx)} ${f(dy)}Z`;
  };
  // Symbols are fanned out where planets sit close together, so they never overlap.
  const sorted = [...western.planets].sort((a: any, b: any) => a.longitude - b.longitude);
  const drawn: number[] = spreadSymbols(sorted.map((p: any) => p.longitude));
  const summary = western.planets.map((p: any) => t('{0} in {1}', [t(p.name), t(p.sign)])).join(', ');

  return (
    <View style={styles.figure}>
      <Svg viewBox="0 0 400 400" style={styles.svg} accessibilityLabel={`${t('Western birth chart')}. ${summary}`}>
        <Circle cx={C} cy={C} r={192} fill={Colors.raised} stroke={Colors.accent} strokeWidth={2.5} />
        <Circle cx={C} cy={C} r={158} fill={Colors.surface} stroke={Colors.accent} strokeWidth={1.5} />
        {western.houses?.map((h: any) => <Path key={`s${h.house}`} d={slice(h)} fill={h.house === selected ? Colors.raised : Colors.surface} onPress={onSelect ? () => onSelect(h.house) : undefined} />)}
        <Circle cx={C} cy={C} r={158} fill="none" stroke={Colors.accent} strokeWidth={1.5} pointerEvents="none" />
        <Circle cx={C} cy={C} r={62} fill={Colors.tint} stroke={Colors.line} strokeWidth={1.5} pointerEvents="none" />
        <G pointerEvents="none">
          {SIGNS.map((name: string, i: number) => {
            const [x, y] = point(i * 30 + 15, 175);
            return (
              <G key={name}>
                <Path d={line(i * 30, 158, 192)} stroke={Colors.accent} strokeWidth={1} />
                <SvgText x={x} y={y + 17 * MID} textAnchor="middle" fontFamily={Fonts.symbols} fontSize={17} fill={Colors.accentText}>{SIGN_GLYPHS[i]}</SvgText>
              </G>
            );
          })}
          {western.houses?.map((h: any) => {
            const [x, y] = point(h.cusp + span(h) / 2, 76);
            const angular = [1, 4, 7, 10].includes(h.house);
            return (
              <G key={h.house}>
                <Path d={line(h.cusp, 62, 158)} stroke={angular ? Colors.accent : Colors.line} strokeWidth={angular ? 2.5 : 1} />
                <SvgText x={x} y={y + 10 * MID} textAnchor="middle" fontFamily={Fonts.text} fontSize={10} fill={Colors.muted}>{h.house}</SvgText>
              </G>
            );
          })}
          {sorted.map((p: any, i: number) => {
            const [x, y] = point(drawn[i], SYMBOL_RING);
            const [tx, ty] = point(p.longitude, 151);
            const [lx, ly] = point(drawn[i], SYMBOL_RING + 13);
            const moved = Math.abs(((drawn[i] - p.longitude + 540) % 360) - 180) > 0.5;
            return (
              <G key={p.name}>
                <Path d={line(p.longitude, 151, 158)} stroke={Colors.ink} strokeWidth={1.5} />
                {moved ? <Path d={`M${f(tx)} ${f(ty)}L${f(lx)} ${f(ly)}`} stroke={Colors.muted} strokeWidth={1} fill="none" /> : null}
                {/* Every symbol sits on a small disc of the wheel's own colour, so a line never runs through it. */}
                <Circle cx={x} cy={y} r={10} fill={selected && p.house === selected ? Colors.raised : Colors.surface} />
                {p.name === 'Sun' ? (
                  // The Sun is drawn, not typed: a ring with a dot is the one symbol the symbol font lacks.
                  <G><Circle cx={x} cy={y} r={7} fill="none" stroke={Colors.ink} strokeWidth={1.7} /><Circle cx={x} cy={y} r={1.8} fill={Colors.ink} /></G>
                ) : (
                  <SvgText x={x} y={y + 19 * MID} textAnchor="middle" fontFamily={Fonts.symbols} fontSize={19} fill={Colors.ink}>{`${PLANET_GLYPHS[p.name as keyof typeof PLANET_GLYPHS]}︎`}</SvgText>
                )}
              </G>
            );
          })}
        </G>
      </Svg>
      <Hint>
        {western.ascendant
          ? `${t('The ascendant is on the left. Inner numbers are houses (Placidus).')}${onSelect ? ` ${t('Choose a house to read what it means.')}` : ''}`
          : t('Birth time unknown, so houses and the ascendant are left out and Aries starts on the left.')}
      </Hint>
    </View>
  );
}

const styles = StyleSheet.create({
  figure: { gap: Spacing.two },
  svg: { width: '100%', aspectRatio: 1 },
});
