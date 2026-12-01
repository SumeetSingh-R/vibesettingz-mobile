import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { api } from '@/lib/api';
import { RASHIS, SIGNS, SIGN_GLYPHS, todayISO } from '@/lib/format';
import { useLanguage, useT } from '@/lib/i18n';
import { useSystem, type System } from '@/lib/system';

import { Body, Card, ErrorText, Heading, Hint, Loading, Pills } from './ui';

type Reading = { sign: number; signName: string; content: { title: string; text: string; tone: 'supportive' | 'steady' | 'demanding'; moon: { sign: string; nakshatra?: string } } };
const TONES = { supportive: 'A supportive day', steady: 'A steady day', demanding: 'A demanding day' } as const;

/** The general reading for a sign: the system, the twelve signs, and today's reading. Needs no account. */
export function HoroscopeReader() {
  const t = useT();
  const [language] = useLanguage();
  const [system, setSystem] = useSystem();
  const [sign, setSign] = useState(1);
  const [state, setState] = useState<{ key: string; readings: Reading[] | null; error: string | null }>({ key: '', readings: null, error: null });
  const date = todayISO();
  // English and Hinglish read the engine's own English; other languages ask the server for theirs.
  const lang = language === 'en' || language === 'hg' ? '' : `&lang=${language}`;
  const key = `${system}:${date}:${lang}`;

  useEffect(() => {
    let live = true;
    api<{ readings: Reading[] }>(`/api/horoscope?system=${system}&date=${date}${lang}`)
      .then((d) => { if (live) setState({ key, readings: d.readings, error: null }); })
      .catch((e: Error) => { if (live) setState({ key, readings: null, error: e.message }); });
    return () => { live = false; };
  }, [key, system, date, lang]);

  const current = state.key === key ? state : { key, readings: null, error: null };
  const names = system === 'vedic' ? RASHIS : SIGNS;
  const reading = current.readings?.find((r) => r.sign === sign) ?? null;
  const systems: readonly (readonly [System, string])[] = system === 'vedic'
    ? [['vedic', t('Vedic, by Moon sign')], ['western', t('Western, by Sun sign')]]
    : [['western', t('Western, by Sun sign')], ['vedic', t('Vedic, by Moon sign')]];

  return (
    <View style={styles.reader}>
      <Pills label={t('Astrology system')} options={systems} value={system} onChange={setSystem} />
      <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={system === 'vedic' ? t('Choose your Moon sign') : t('Choose your Sun sign')}>
        {names.map((name, i) => {
          const on = sign === i + 1;
          return (
            <Pressable key={name} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={t(name)} onPress={() => setSign(i + 1)} style={[styles.tile, on && styles.tileOn]}>
              <Text style={[styles.glyph, on && styles.onText]}>{SIGN_GLYPHS[i]}</Text>
              <Text style={[styles.tileName, on && styles.onText]} numberOfLines={1} adjustsFontSizeToFit>{t(name)}</Text>
            </Pressable>
          );
        })}
      </View>
      {current.error ? <ErrorText>{t(current.error)}</ErrorText> : null}
      {!current.error && !current.readings ? <Loading label={t("Loading today's readings…")} /> : null}
      {reading ? (
        <Card>
          <View style={styles.tag}><Text style={styles.tagText}>{t(TONES[reading.content.tone])}</Text></View>
          <Heading>{t(reading.signName)}: {reading.content.title}</Heading>
          <Body>{reading.content.text}</Body>
          <Hint>{t('Moon today in {0}', [t(reading.content.moon.sign)])}{reading.content.moon.nakshatra ? `, ${t(reading.content.moon.nakshatra)}` : ''}.</Hint>
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  reader: { gap: Spacing.three },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: { width: '23%', flexGrow: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 4, borderRadius: Radius.card, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface },
  tileOn: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  glyph: { fontSize: 24, lineHeight: 28, color: Colors.accentText },
  tileName: { fontFamily: Fonts.textMedium, fontSize: 14, color: Colors.ink },
  onText: { color: '#fff' },
  tag: { alignSelf: 'flex-start', backgroundColor: Colors.raised, borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  tagText: { fontFamily: Fonts.textBold, fontSize: 13, color: Colors.ink },
});
