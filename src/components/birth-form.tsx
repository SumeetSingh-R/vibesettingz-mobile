import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';

import { Button, Check, ErrorText, Field, Hint, Pills } from './ui';

export type Place = { label: string; latitude: number | string; longitude: number | string; timezone: string };
export type BirthValues = { name: string; relation: string; date: string; time: string | null; timeUnknown: boolean; place: { label: string; latitude: number; longitude: number; timezone: string } };

/** Birth place: type a few letters and choose a town or city anywhere; or enter coordinates for a small village. */
function PlaceField({ value, onChange }: { value: Place | null; onChange: (next: Place | null) => void }) {
  const t = useT();
  const [query, setQuery] = useState(value?.label ?? '');
  const [results, setResults] = useState<any[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [manual, setManual] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function search(text: string) {
    setQuery(text);
    onChange(null);
    if (timer.current) clearTimeout(timer.current);
    if (text.trim().length < 2) { setResults([]); setStatus('idle'); return; }
    setStatus('loading');
    timer.current = setTimeout(async () => {
      const ticket = ++latest.current;
      try {
        const data = await api<{ places: any[] }>(`/api/places?q=${encodeURIComponent(text.trim())}`);
        if (ticket !== latest.current) return;
        setResults(data.places); setStatus('done');
      } catch { if (ticket === latest.current) setStatus('error'); }
    }, 250);
  }
  function pick(place: any) {
    setQuery(place.label); setResults([]); setStatus('idle');
    onChange({ label: place.label, latitude: place.latitude, longitude: place.longitude, timezone: place.timezone });
  }

  if (manual) {
    const v = value ?? { label: '', latitude: '', longitude: '', timezone: 'Asia/Kolkata' };
    const set = (patch: Partial<Place>) => onChange({ ...v, ...patch });
    return (
      <View style={styles.group}>
        <Field label={t('Place name')}><TextInput style={styles.input} value={v.label} onChangeText={(label) => set({ label })} placeholder={t('Village or town, district')} placeholderTextColor={Colors.muted} accessibilityLabel={t('Place name')} /></Field>
        <View style={styles.row}>
          <View style={styles.grow}><Field label={t('Latitude')}><TextInput style={styles.input} value={String(v.latitude)} onChangeText={(latitude) => set({ latitude })} keyboardType="numbers-and-punctuation" placeholder="26.47" placeholderTextColor={Colors.muted} accessibilityLabel={t('Latitude')} /></Field></View>
          <View style={styles.grow}><Field label={t('Longitude')}><TextInput style={styles.input} value={String(v.longitude)} onChangeText={(longitude) => set({ longitude })} keyboardType="numbers-and-punctuation" placeholder="84.44" placeholderTextColor={Colors.muted} accessibilityLabel={t('Longitude')} /></Field></View>
        </View>
        <Field label={t('Timezone')}><TextInput style={styles.input} value={v.timezone} onChangeText={(timezone) => set({ timezone })} autoCapitalize="none" autoCorrect={false} placeholder="Asia/Kolkata" placeholderTextColor={Colors.muted} accessibilityLabel={t('Timezone')} /></Field>
        <Hint>{t('North and east are positive. All of India uses Asia/Kolkata.')}</Hint>
        <Button kind="link" label={t('Search for a town instead')} onPress={() => { setManual(false); onChange(null); setQuery(''); }} />
      </View>
    );
  }
  return (
    <View style={styles.group}>
      <Field label={t('Place of birth')}>
        <TextInput style={styles.input} value={query} onChangeText={search} autoCorrect={false} placeholder={t('Start typing a town or city')} placeholderTextColor={Colors.muted} accessibilityLabel={t('Place of birth')} />
      </Field>
      {status === 'loading' ? <Hint>{t('Searching…')}</Hint> : null}
      {status === 'error' ? <ErrorText>{t("Place search isn't responding. Try again, or enter coordinates.")}</ErrorText> : null}
      {results.length > 0 ? (
        <View style={styles.results}>
          {results.map((p) => (
            <Pressable key={`${p.label}-${p.latitude}-${p.longitude}`} accessibilityRole="button" onPress={() => pick(p)} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
              <Text style={styles.resultText}>{p.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {status === 'done' && results.length === 0 ? <Hint>{t('No town found with that name. Try the nearest larger town.')}</Hint> : null}
      <Button kind="link" label={t('Small village? Enter coordinates yourself')} onPress={() => { setManual(true); onChange(null); }} />
    </View>
  );
}

const two = (text: string) => text.padStart(2, '0');
function splitDate(iso: string | undefined) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? ''); return m ? { day: String(Number(m[3])), month: String(Number(m[2])), year: m[1] } : { day: '', month: '', year: '' }; }
function splitTime(value: string | null | undefined) {
  const m = /^(\d{2}):(\d{2})/.exec(value ?? '');
  if (!m) return { hour: '', minute: '', pm: false };
  const h = Number(m[1]);
  return { hour: String(h % 12 === 0 ? 12 : h % 12), minute: m[2], pm: h >= 12 };
}
/** A real calendar date between 1800 and 2200, as YYYY-MM-DD, or null. */
function dateOf({ day, month, year }: { day: string; month: string; year: string }): string | null {
  const [d, m, y] = [Number(day), Number(month), Number(year)];
  if (!Number.isInteger(d) || !Number.isInteger(m) || !Number.isInteger(y) || y < 1800 || y > 2200) return null;
  const made = new Date(Date.UTC(y, m - 1, d));
  return made.getUTCFullYear() === y && made.getUTCMonth() === m - 1 && made.getUTCDate() === d ? `${year}-${two(String(m))}-${two(String(d))}` : null;
}

type Props = {
  /** 'quick' asks only for the date, time and place; 'self' adds your name; 'person' their name and how you know them. */
  kind?: 'quick' | 'self' | 'person';
  initial?: Partial<{ name: string; relation: string; date: string; time: string | null; timeUnknown: boolean; place: Place }>;
  submitLabel: string;
  onSubmit: (values: BirthValues) => Promise<void>;
  children?: ReactNode;
};

/**
 * Birth details: a name, the date, the time (or "not known") and the place.
 * The date is typed as day, month and year, and the time as hour, minute and AM or PM, which is how
 * people remember them and works the same on every phone.
 */
export function BirthForm({ kind = 'self', initial, submitLabel, onSubmit, children }: Props) {
  const t = useT();
  const [name, setName] = useState(initial?.name ?? '');
  const [relation, setRelation] = useState(initial?.relation ?? '');
  const [date, setDate] = useState(() => splitDate(initial?.date));
  const [time, setTime] = useState(() => splitTime(initial?.time));
  const [timeUnknown, setTimeUnknown] = useState(initial?.timeUnknown ?? false);
  const [place, setPlace] = useState<Place | null>(initial?.place ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const person = kind === 'person';

  async function submit() {
    setError(null);
    if (kind !== 'quick' && !name.trim()) { setError(person ? t('Enter their name.') : t('Enter your name.')); return; }
    const iso = dateOf(date);
    if (!iso) { setError(t('Enter the date of birth as day, month and year.')); return; }
    const hour = Number(time.hour); const minute = Number(time.minute);
    const timeOk = time.hour !== '' && time.minute !== '' && Number.isInteger(hour) && hour >= 1 && hour <= 12 && Number.isInteger(minute) && minute >= 0 && minute <= 59;
    if (!timeUnknown && !timeOk) { setError(person ? t('Choose the hour and minute of birth, or tick "I don\'t know their birth time".') : t('Choose the hour and minute of birth, or tick "I don\'t know my birth time".')); return; }
    const latitude = Number(place?.latitude); const longitude = Number(place?.longitude);
    if (!place || place.latitude === '' || place.longitude === '' || !place.timezone || !place.label.trim() || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      setError(t('Choose a birth place from the list, or enter its coordinates.')); return;
    }
    const clock = timeUnknown ? null : `${two(String((hour % 12) + (time.pm ? 12 : 0)))}:${two(String(minute))}`;
    setBusy(true);
    try {
      await onSubmit({ name: name.trim(), relation: relation.trim(), date: iso, time: clock, timeUnknown, place: { label: place.label.trim(), latitude, longitude, timezone: place.timezone.trim() } });
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const digits = (max: number) => (text: string) => text.replace(/\D/g, '').slice(0, max);
  return (
    <View style={styles.form}>
      {kind === 'quick' ? null : (
        <Field label={person ? t('Their name') : t('Your name')}>
          <TextInput style={styles.input} value={name} onChangeText={setName} maxLength={80} autoComplete={person ? 'off' : 'name'} placeholder={person ? t('Whose chart is this?') : t('What should we call you?')} placeholderTextColor={Colors.muted} accessibilityLabel={person ? t('Their name') : t('Your name')} />
        </Field>
      )}
      {person ? (
        <Field label={t('How you know them (optional)')}>
          <TextInput style={styles.input} value={relation} onChangeText={setRelation} maxLength={40} placeholder={t('Husband, mother, friend…')} placeholderTextColor={Colors.muted} accessibilityLabel={t('How you know them (optional)')} />
        </Field>
      ) : null}
      <Field label={t('Date of birth')}>
        <View style={styles.row}>
          <TextInput style={[styles.input, styles.small]} value={date.day} onChangeText={(v) => setDate({ ...date, day: digits(2)(v) })} keyboardType="number-pad" placeholder={t('Day')} placeholderTextColor={Colors.muted} accessibilityLabel={t('Day')} />
          <TextInput style={[styles.input, styles.small]} value={date.month} onChangeText={(v) => setDate({ ...date, month: digits(2)(v) })} keyboardType="number-pad" placeholder={t('Month')} placeholderTextColor={Colors.muted} accessibilityLabel={t('Month')} />
          <TextInput style={[styles.input, styles.grow]} value={date.year} onChangeText={(v) => setDate({ ...date, year: digits(4)(v) })} keyboardType="number-pad" placeholder={t('Year')} placeholderTextColor={Colors.muted} accessibilityLabel={t('Year')} />
        </View>
      </Field>
      <Field label={t('Time of birth')}>
        <View style={[styles.row, timeUnknown && styles.off]}>
          <TextInput style={[styles.input, styles.small]} value={time.hour} editable={!timeUnknown} onChangeText={(v) => setTime({ ...time, hour: digits(2)(v) })} keyboardType="number-pad" placeholder={t('Hour')} placeholderTextColor={Colors.muted} accessibilityLabel={t('Hour')} />
          <TextInput style={[styles.input, styles.small]} value={time.minute} editable={!timeUnknown} onChangeText={(v) => setTime({ ...time, minute: digits(2)(v) })} keyboardType="number-pad" placeholder={t('Minute')} placeholderTextColor={Colors.muted} accessibilityLabel={t('Minute')} />
          <Pills label={t('AM or PM')} options={[['am', 'AM'], ['pm', 'PM']] as const} value={time.pm ? 'pm' : 'am'} onChange={(v) => { if (!timeUnknown) setTime({ ...time, pm: v === 'pm' }); }} />
        </View>
        <Hint>{timeUnknown ? t('No problem. The chart is drawn from the Moon sign instead.') : person ? t('Choose the hour and minute. Their birth certificate usually has it.') : t('Choose the hour and minute. Your birth certificate usually has it.')}</Hint>
        <Check checked={timeUnknown} onChange={setTimeUnknown} label={person ? t("I don't know their birth time") : t("I don't know my birth time")} />
      </Field>
      <PlaceField value={place} onChange={setPlace} />
      {children}
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Button label={submitLabel} onPress={submit} busy={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.three },
  group: { gap: Spacing.two },
  input: { minHeight: 52, borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.card, paddingHorizontal: Spacing.three, backgroundColor: Colors.surface, fontFamily: Fonts.text, fontSize: 17, color: Colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  small: { width: 84 },
  grow: { flex: 1, minWidth: 96 },
  off: { opacity: 0.45 },
  results: { borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.card, backgroundColor: Colors.surface, overflow: 'hidden' },
  result: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.three, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.line },
  pressed: { backgroundColor: Colors.raised },
  resultText: { fontFamily: Fonts.text, fontSize: 16, color: Colors.ink },
});
