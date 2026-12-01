import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';

import { Field, Hint, Input } from './ui';

/**
 * "Lives in": type a few letters and choose a town or city anywhere in the world. What is kept is the
 * town and its country as text ("Lisbon, Portugal"); a place that is not in the list can still be typed.
 */
export function CityField({ label, value, onChange }: { label: string; value: string; onChange: (next: string) => void }) {
  const t = useT();
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  function search(text: string) {
    onChange(text);
    if (timer.current) clearTimeout(timer.current);
    if (text.trim().length < 2) { setResults([]); setLoading(false); return; }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const ticket = ++latest.current;
      try {
        const data = await api<{ places: any[] }>(`/api/places?q=${encodeURIComponent(text.trim())}`);
        if (ticket === latest.current) { setResults(data.places); setLoading(false); }
      } catch { if (ticket === latest.current) { setResults([]); setLoading(false); } }
    }, 250);
  }
  function pick(place: any) { onChange(`${place.name}, ${place.countryName}`.slice(0, 80)); setResults([]); setLoading(false); }
  return (
    <Field label={label}>
      <Input value={value} maxLength={80} onChangeText={search} autoCorrect={false} placeholder={t('Start typing a town or city')} accessibilityLabel={label} />
      {loading ? <Hint>{t('Searching…')}</Hint> : null}
      {results.length > 0 ? (
        <View style={styles.results}>
          {results.map((p) => <Pressable key={`${p.label}-${p.latitude}-${p.longitude}`} accessibilityRole="button" onPress={() => pick(p)} style={styles.result}><Text style={styles.resultText}>{p.label}</Text></Pressable>)}
        </View>
      ) : null}
    </Field>
  );
}

const styles = StyleSheet.create({
  results: { borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.card, backgroundColor: Colors.surface, overflow: 'hidden' },
  result: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.three, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.line },
  resultText: { fontFamily: Fonts.text, fontSize: 16, color: Colors.ink },
});
