import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { useNav } from '@/lib/nav';
import { useSystem, type System } from '@/lib/system';
import { currentLocale } from '@/shared/web/src/lib/format.js';
import { CUISINES, DIETS, DRINKING, FAMILY_TYPES, LOOKING_FOR, MARITAL, PAIRING_ABOUT, SMOKING, feetInches, incomeLabel, labelOf, whyLines } from '@/shared/web/src/lib/meet.js';

import { Body, Button, Card, Heading, Hint, Notice, Pills, Strong } from './ui';

export const KOOTA_ABOUT: Record<string, string> = {
  Varna: 'Outlook and values: whether the two see work and duty in a similar way.',
  Vashya: 'Mutual pull: how naturally each responds to the other.',
  Tara: 'Wellbeing together, counted from each birth star to the other.',
  Yoni: 'Physical and instinctive compatibility.',
  'Graha Maitri': 'Friendship of minds: how the lords of the two Moon signs get on.',
  Gana: 'Temperament: gentle, worldly or forceful natures.',
  Bhakoot: 'Family life and prosperity, from how far apart the Moon signs are.',
  Nadi: 'Health and children. The heaviest test of the eight.',
};
export const testAbout = (name: string) => KOOTA_ABOUT[name] ?? (PAIRING_ABOUT as Record<string, string>)[name] ?? '';

const line = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');
/** Where they live and what they do; then height, background and language. */
export function summaryLines(person: any): string[] {
  return [line([person.city, person.work]), line([person.height_cm ? feetInches(person.height_cm) : null, line([person.religion, person.community]).replace(' · ', ', '), person.mother_tongue])].filter(Boolean);
}
/** The one thing most worth talking about, as a sentence. Null when there is nothing to flag. */
export function careSentence(care: any, t: (text: string, vars?: (string | number)[]) => string): string | null {
  return !care ? null
    : care.kind === 'dosha' ? t('{0} is present, so this is an area to talk through. The eight tests show the detail.', [t(care.name)])
      : care.kind === 'cancelled' ? t('{0} is found, but tradition treats it as cancelled for the two of you.', [t(care.name)])
        : care.kind === 'manglik' ? t('One of you is Manglik and the other is not. Many families ask about this.')
          : t('{0} scores low: {1} of {2}.', [t(care.name), care.score, care.max]);
}
/** Short facts as rounded labels. */
export function ChipList({ items }: { items: string[] }) {
  return <View style={styles.chips}>{items.map((x) => <View key={x} style={styles.chip}><Text style={styles.chipText}>{x}</Text></View>)}</View>;
}
/** Label and value pairs, one under another. */
export function FactsList({ items }: { items: [string, string][] }) {
  return <View style={styles.facts}>{items.map(([k, v]) => <View key={k} style={styles.factRow}><Text style={styles.factKey}>{k}</Text><Text style={styles.factValue}>{v}</Text></View>)}</View>;
}

/** Why two people fit: the tests that went best, the thing to talk about, and the preference checks. */
export function Why({ person, link = false, base = '', forName = null }: { person: any; link?: boolean; base?: string; forName?: string | null }) {
  const t = useT();
  const nav = useNav();
  const [system, setSystem] = useSystem();
  const { match, fit } = person;
  const { good, care } = whyLines(match) as { good: any[]; care: any };
  const careText = careSentence(care, t);
  const facts = ([
    [t('Looking for'), t(labelOf(LOOKING_FOR, person.looking_for) ?? '')], [t('Education'), person.education], [t('Marital status'), t(labelOf(MARITAL, person.marital_status) ?? '')],
    [t('Favourite food'), t(labelOf(CUISINES, person.favourite_food) ?? '')],
    [t('Income'), person.income_range ? incomeLabel(person.income_range, person.income_currency, t, currentLocale()) : ''], [t('Family'), t(labelOf(FAMILY_TYPES, person.family_type) ?? '')], [t('Parents'), person.parents], [t('Siblings'), person.siblings],
    [t('More about me'), person.other_info],
  ] as [string, string][]).filter(([, v]) => v);
  const habits = [labelOf(DIETS, person.diet), labelOf(DRINKING, person.drinking), labelOf(SMOKING, person.smoking)].filter(Boolean).map((x) => t(x as string));
  const order: readonly (readonly [System, string])[] = system === 'vedic' ? [['vedic', t('Vedic')], ['western', t('Western')]] : [['western', t('Western')], ['vedic', t('Vedic')]];
  return (
    <View style={styles.wrap}>
      <Heading>{forName ? t('Green flags for {0} and {1}', [forName, person.display_name]) : t('Green flags with {0}', [person.display_name])}</Heading>
      <Notice>
        <Text style={styles.bold}>{t('Vibe score {0}/{1}', [match.total, match.max])} · {t(match.band)}{'\n'}</Text>
        <Text style={styles.small}>{match.system === 'western' ? t('Out of 100, from the signs of the Sun, Moon, Venus, Mars and rising sign in both charts.') : `${t('Out of 36 kundli points, worked out from both birth charts.')} ${t('18 is the traditional pass mark.')}`}</Text>
      </Notice>
      {match.other ? <Pills label={t('Astrology system')} options={order} value={system} onChange={setSystem} /> : null}
      {person.family_helps ? <Hint>{t('A family member helps {0} with this profile.', [person.display_name])}</Hint> : null}
      {good.map((k) => (
        <View key={k.name} style={styles.line}><Text style={styles.good}>✓</Text><Text style={styles.lineText}><Text style={styles.bold}>{t(k.name)} {k.score} / {k.max}. </Text><Text style={styles.muted}>{t(testAbout(k.name))}</Text></Text></View>
      ))}
      {careText ? <View style={styles.line}><Text style={styles.care}>!</Text><Text style={styles.lineText}><Text style={styles.bold}>{t('Talk about this.')} </Text>{careText}</Text></View> : null}
      <Card>
        <Strong>{forName ? t('Fits {0} of {1} preferences', [fit.passed, fit.checks.length]) : t('Fits {0} of your {1} preferences', [fit.passed, fit.checks.length])}</Strong>
        <View style={styles.chips}>
          {(fit.checks as [string, boolean][]).map(([label, ok]) => <View key={label} style={[styles.checkChip, !ok && styles.miss]}><Text style={[styles.checkText, !ok && styles.missText]}>{ok ? '✓' : '×'} {t(label)}</Text></View>)}
        </View>
      </Card>
      {person.about ? <Card><Hint>{t('Perks of dating me')}</Hint><Body>{person.about}</Body></Card> : null}
      {facts.length ? <FactsList items={facts} /> : null}
      {habits.length || person.interests?.length ? <ChipList items={[...habits, ...(person.interests ?? [])]} /> : null}
      <Hint>{t("Neither of you can see the other's date, time or place of birth. Only the result is shared.")}</Hint>
      {link ? <Button kind="outline" label={t('Open full profile')} onPress={() => nav.go(`${base}/people/${person.user_id}`)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  bold: { fontFamily: Fonts.textBold },
  small: { fontSize: 14, color: Colors.muted },
  muted: { color: Colors.muted },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  lineText: { flex: 1, fontFamily: Fonts.text, fontSize: 16, lineHeight: 23, color: Colors.ink },
  good: { width: 26, height: 26, borderRadius: 13, textAlign: 'center', lineHeight: 26, overflow: 'hidden', backgroundColor: '#dcf1e6', color: Colors.good, fontFamily: Fonts.textBold },
  care: { width: 26, height: 26, borderRadius: 13, textAlign: 'center', lineHeight: 26, overflow: 'hidden', backgroundColor: Colors.tint, color: Colors.warn, fontFamily: Fonts.textBold },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: Colors.raised, borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  chipText: { fontFamily: Fonts.textMedium, fontSize: 14, color: Colors.ink },
  checkChip: { backgroundColor: '#dcf1e6', borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  checkText: { fontFamily: Fonts.textMedium, fontSize: 13, color: Colors.good },
  miss: { backgroundColor: Colors.raised },
  missText: { color: Colors.muted },
  facts: { backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, paddingHorizontal: Spacing.three },
  factRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three, paddingVertical: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.line },
  factKey: { fontFamily: Fonts.text, fontSize: 14, color: Colors.muted },
  factValue: { flex: 1, textAlign: 'right', fontFamily: Fonts.textMedium, fontSize: 15, color: Colors.ink },
});
