import { Image } from 'expo-image';
import { StyleSheet, Text, View, type ImageStyle, type StyleProp } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';

import { Colors, Fonts } from '@/constants/theme';
import { useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { photoLinks } from '@/lib/photos';

/** A short-lived link to one stored photo, remembered for most of its life. */
export function usePhotoLink(path: string | null) {
  return useRemembered<string | false>(path ? `photoLink:${path}` : null, () => photoLinks([path!]).then((l) => l[path!] ?? false), { maxAge: 50 * 60 * 1000 }).data || null;
}

/** A person's approved main photo, or their initial when there is none yet. `size` gives a round one; without it, it fills its box. */
export function Face({ person, size, style }: { person: { display_name: string; photos?: string[] | null }; size?: number; style?: StyleProp<ImageStyle> }) {
  const link = usePhotoLink(person.photos?.[0] ?? null);
  const shape = size ? { width: size, height: size, borderRadius: size / 2 } : styles.fill;
  if (link) return <Image source={{ uri: link }} style={[shape, style]} contentFit="cover" accessibilityIgnoresInvertColors />;
  return <View style={[styles.initial, shape, style as object]}><Text style={[styles.letter, { fontSize: size ? size * 0.42 : 96 }]}>{person.display_name.trim().charAt(0).toUpperCase()}</Text></View>;
}

/** The score as a ring: how much of the whole it fills, with the number in the middle. */
export function Ring({ total, max, size = 96 }: { total: number; max: number; size?: number }) {
  const t = useT();
  const c = 2 * Math.PI * 54;
  return (
    <Svg width={size} height={size} viewBox="0 0 128 128" accessibilityLabel={t('{0} out of {1} points', [total, max])}>
      <Defs><LinearGradient id="ring-fill" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#7a54d6" /><Stop offset="1" stopColor="#e58a6d" /></LinearGradient></Defs>
      <Circle cx={64} cy={64} r={54} fill="none" stroke={Colors.raised} strokeWidth={12} />
      <Circle cx={64} cy={64} r={54} fill="none" stroke="url(#ring-fill)" strokeWidth={12} strokeLinecap="round" strokeDasharray={`${(total / max) * c} ${c}`} transform="rotate(-90 64 64)" />
      <SvgText x={64} y={68} textAnchor="middle" fontFamily={Fonts.display} fontSize={34} fill={Colors.ink}>{total}</SvgText>
      <SvgText x={64} y={88} textAnchor="middle" fontFamily={Fonts.text} fontSize={13} fill={Colors.muted}>{t('of {0}', [max])}</SvgText>
    </Svg>
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  initial: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.raised },
  letter: { fontFamily: Fonts.display, color: Colors.accentText },
});
