import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Button, Card, ErrorText, Heading, Hint, Loading, Notice, Screen, Strong, Title } from '@/components/ui';
import { Colors, Fonts, Gradients, Radius, Spacing } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { api } from '@/lib/api';
import { HOUSE_NAMES, deviceTimeZone, todayISO } from '@/lib/format';
import { useLanguage, useT } from '@/lib/i18n';
import { useInbox } from '@/lib/inbox';
import { useNav } from '@/lib/nav';
import { useSystem } from '@/lib/system';

const TONES = { supportive: 'A supportive day', steady: 'A steady day', demanding: 'A demanding day' } as const;
// The Western reading arrives as plain facts (a sign, a house, a phase, an angle); these put them into
// words. The same English lines are used on the website, so they share its translations.
const WESTERN_HOUSE_TOPICS = [
  'you, your body and how you come across', 'money, belongings and what you value', 'talking, learning, siblings and short trips',
  'home, family and where you come from', 'romance, play, creativity and children', 'daily work, routines and health habits',
  'partners and close one-to-one relationships', 'shared money, trust and deep change', 'travel, study and the bigger picture',
  'career, standing and long-term goals', 'friends, groups and hopes for the future', 'rest, privacy and time alone',
];
const VEDIC_HOUSE_TOPICS = [
  'self, body and temperament', 'money, speech and family', 'courage, effort and siblings', 'home, mother, property and peace of mind',
  'children, creativity and learning', 'daily work, health, debts and rivals', 'marriage and partnerships', 'longevity, sudden change and shared money',
  'fortune, faith, father and long journeys', 'career and reputation', 'gains, income and friends', 'expenses, rest, solitude and foreign places',
];
const PHASES: Record<string, [string, string]> = {
  new: ['New Moon', 'A quiet start. Good for setting one intention, not for forcing results.'],
  waxing_crescent: ['Waxing crescent', 'The Moon is growing. Small first steps taken now tend to build.'],
  first_quarter: ['First quarter', 'A point of decision: choose, then act.'],
  waxing_gibbous: ['Waxing gibbous', 'Nearly full. A time to refine and finish what you began.'],
  full: ['Full Moon', 'Feelings are out in the open. Good for honest talk, less so for hasty reactions.'],
  waning_gibbous: ['Waning gibbous', 'Just past full. A time to share what you learned and say thank you.'],
  last_quarter: ['Last quarter', 'A good moment to drop what is not working.'],
  waning_crescent: ['Waning crescent', 'The Moon is fading. Rest, tidy up and let things end before the next start.'],
};
const PLANET_AREAS: Record<string, string> = {
  Sun: 'your confidence and sense of purpose', Moon: 'your feelings and need for comfort', Mercury: 'how you think and talk', Venus: 'affection and what you enjoy',
  Mars: 'your drive and your temper', Jupiter: 'optimism and good fortune', Saturn: 'duty and self-discipline',
};
const ANGLES: Record<string, string> = { Conjunction: 'a conjunction: the two sit together', Sextile: 'a sextile: a friendly angle', Square: 'a square: an angle of friction', Trine: 'a trine: the easiest angle', Opposition: 'an opposition: the two face each other' };

function Why({ title, children }: { title: string; children: string }) {
  return <Card><Strong>{title}</Strong><Hint>{children}</Hint></Card>;
}

/** The engine's working for the day, the Western way or the Vedic way, whichever the reading was written in. */
function DayFacts({ day }: { day: any }) {
  const t = useT();
  const house = (n: number) => t(HOUSE_NAMES[n - 1]);
  if (day.system === 'western') {
    const topics = (n: number) => t(WESTERN_HOUSE_TOPICS[n - 1]);
    const [phaseName, phaseLine] = PHASES[day.moonPhase.key] ?? PHASES.new;
    return (
      <>
        <Why title={t('Moon in {0}', [t(day.moon.sign)])}>
          {day.moon.basis === 'houses' ? t('It is passing through your {0}: {1}.', [house(day.moon.house), topics(day.moon.house)]) : t('Counted from your Sun sign, it lights up the {0}: {1}.', [house(day.moon.house), topics(day.moon.house)])}
        </Why>
        <Why title={t('Moon phase: {0}', [t(phaseName)])}>{t(phaseLine)}</Why>
        {day.aspect ? (
          <Why title={day.aspect.nature === 'easy' ? t('The Moon supports your {0}', [t(day.aspect.planet)]) : t('The Moon tests your {0}', [t(day.aspect.planet)])}>
            {t('Today the Moon makes {0} with the {1} in your birth chart, which stands for {2}.', [t(ANGLES[day.aspect.type]), t(day.aspect.planet), t(PLANET_AREAS[day.aspect.planet])])}
          </Why>
        ) : (
          <Why title={t('Sun in your {0}', [house(day.sun.house)])}>{t("This month's focus: {0}. The Sun spends about a month in each house.", [topics(day.sun.house)])}</Why>
        )}
        <Why title={t('Jupiter in your {0}, Saturn in your {1}', [house(day.jupiter.house), house(day.saturn.house)])}>
          {t('Jupiter brings about a year of growth to {0}. Saturn asks for two to three years of steady effort with {1}.', [topics(day.jupiter.house), topics(day.saturn.house)])}
        </Why>
      </>
    );
  }
  const tara = ({ good: t('Good for new starts.'), difficult: t('Better for routine work than new starts.'), mixed: t('A reflective day more than a day for launches.') } as Record<string, string>)[day.tara.quality];
  const topics = t(day.theme.topics ?? VEDIC_HOUSE_TOPICS[day.theme.house - 1]);
  return (
    <>
      <Why title={t('Moon in {0}', [t(day.moon.rashi)])}>
        {day.theme.basis === 'lagna' ? t('It sits in your {0}: {1}.', [house(day.theme.house), topics]) : t('Counted from your Moon sign, it lights up the {0}: {1}.', [house(day.theme.house), topics])}
      </Why>
      <Why title={t('Star of the day: {0}', [t(day.tara.name)])}>{`${t('The "{0}" star for your birth star.', [t(day.tara.meaning)])} ${tara}`}</Why>
      {day.dasha ? <Why title={t('Your period: {0}, with {1}', [t(day.dasha.maha), t(day.dasha.antar)])}>{t('This sub-period runs until {0}.', [new Date(day.dasha.antarEnd).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })])}</Why> : null}
      {day.saturn?.phase ? <Why title={t('Saturn: {0}', [t(day.saturn.phase)])}>{t(day.saturn.note)}</Why> : null}
    </>
  );
}

/** Today, read from the member's own chart by the backend, in the system they have chosen. */
export default function Today() {
  const t = useT();
  const { self, loading } = useAccount();
  const [language] = useLanguage();
  const [system] = useSystem();
  const nav = useNav();
  const { fresh } = useInbox();
  const date = todayISO();
  const key = self ? `${self.id}:${date}:${language}:${system}` : '';
  const [state, setState] = useState<{ key: string; data: any; error: string | null }>({ key: '', data: null, error: null });

  useEffect(() => {
    if (!self) return undefined;
    let live = true;
    api('/api/today', { method: 'POST', auth: true, body: { birthProfileId: self.id, language, date, timezone: deviceTimeZone(), system } })
      .then((data) => { if (live) setState({ key, data, error: null }); })
      .catch((e: Error) => { if (live) setState({ key, data: null, error: e.message }); });
    return () => { live = false; };
  }, [self, key, language, date, system]);

  const longDate = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const current = state.key === key ? state : { key, data: null, error: null };

  if (loading) return <Screen tabs><Loading label={t('Loading your profile…')} /></Screen>;
  if (!self) return <Screen tabs><Loading label={t('Loading your profile…')} /></Screen>;
  const data = current.data;
  return (
    <Screen tabs>
      <View style={styles.top}>
        <Hint>{longDate}</Hint>
        <Button small kind={fresh > 0 ? 'primary' : 'soft'} label={fresh > 0 ? `${t('Notifications')} · ${fresh}` : t('Notifications')} onPress={() => nav.go('/notifications')} />
      </View>
      {current.error ? <ErrorText>{t(current.error)}</ErrorText> : null}
      {!data && !current.error ? <Loading label={t('Reading today against your chart…')} /> : null}
      {data ? (
        <>
          <LinearGradient colors={Gradients.arch} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.arch}>
            <View style={styles.tag}><Text style={styles.tagText}>{t(TONES[data.day.tone as keyof typeof TONES])}</Text></View>
            <Hint style={styles.archNote}>{t('Moon in {0}', [t(data.day.moon.sign ?? data.day.moon.rashi)])}</Hint>
          </LinearGradient>
          <Title>{data.reading.title}</Title>
          <Hint>{t('Read from your own chart, {0}.', [self.name])}</Hint>
          <Button kind="link" label={t('Open my chart')} onPress={() => nav.go(`/charts/${self.id}`)} />
          {data.reading.source === 'rules' && (data.reading.language ?? language) !== language ? <Notice>{t('This reading could not be written in your language just now, so it is shown in English.')}</Notice> : null}
          <Body>{data.reading.text}</Body>
          {data.reading.goodFor ? <Card><Hint>{t('Good for')}</Hint><Strong>{data.reading.goodFor}</Strong></Card> : null}
          {data.reading.takeCare ? <Card><Hint>{t('Go gently with')}</Hint><Strong>{data.reading.takeCare}</Strong></Card> : null}
          <Heading style={styles.why}>{t('Why today reads this way')}</Heading>
          <DayFacts day={data.day} />
          <Button label={t('Ask about your day')} onPress={() => nav.go('/ask')} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  arch: { alignSelf: 'flex-start', width: 150, height: 120, borderTopLeftRadius: 75, borderTopRightRadius: 75, borderBottomLeftRadius: Radius.card, borderBottomRightRadius: Radius.card, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: Spacing.three, gap: 6 },
  tag: { backgroundColor: Colors.surface, borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  tagText: { fontFamily: Fonts.textBold, fontSize: 13, color: Colors.ink },
  archNote: { color: Colors.ink },
  why: { marginTop: Spacing.three },
});
