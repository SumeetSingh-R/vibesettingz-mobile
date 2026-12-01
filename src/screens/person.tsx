import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Face, Ring } from '@/components/face';
import { Report } from '@/components/report';
import { Back, Body, Button, ErrorText, Heading, Hint, Loading, Notice, Pills, Screen, Title } from '@/components/ui';
import { ChipList, FactsList, Why, summaryLines, testAbout } from '@/components/why';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { Acting, useActor } from '@/lib/acting';
import { useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { decide, forgetDiscover, setSuggestion, useDiscover, useMeetProfile } from '@/lib/meet-data';
import { useNav } from '@/lib/nav';
import { photoLinks } from '@/lib/photos';
import { NAKSHATRAS } from '@/shared/engine/src/constants.mjs';
import { manglik } from '@/shared/engine/src/match.mjs';
import { RASHIS, SIGNS } from '@/shared/web/src/lib/format.js';
import { chartFromKeys } from '@/shared/web/src/lib/meet.js';

import { RoundButton } from './discover';

function PersonBody() {
  const t = useT();
  const nav = useNav();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { own, userId, acting, base } = useActor();
  const { self } = useAccount();
  const meet = useMeetProfile(userId);
  const { data: people, set } = useDiscover(userId, meet.data?.profile ?? null, self?.id ?? null, Boolean(acting));
  const [shown, setShown] = useState(0);
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [thanks, setThanks] = useState(false);
  const person = people?.find((p) => p.user_id === id) ?? null;
  const paths: string[] = person?.photos ?? [];
  const links = useRemembered<Record<string, string>>(paths.length ? `photoLinks:${paths.join('|')}` : null, () => photoLinks(paths), { maxAge: 50 * 60 * 1000 });
  const discover = `${base}/${acting ? 'discover' : 'match'}`;

  if (meet.data && !meet.data.profile) {
    return acting
      ? <><Title>{t('{0} has not set up a profile yet', [acting.name])}</Title><Button label={t('Back to family')} onPress={() => nav.replace('/family')} /></>
      : <><Title>{t('Meet people who fit your kundli')}</Title><Button label={t('Set up my profile')} onPress={() => nav.replace('/me')} /></>;
  }
  if (!people) return <Loading label={t('Loading…')} />;
  if (!person) return <><Title>{t('This profile is not available')}</Title><Body>{t('They may have paused or removed their profile.')}</Body><Button label={t('Go to Vibe match')} onPress={() => nav.replace(discover)} /></>;

  const canLike = !acting || acting.can_like;
  const canChat = !acting || acting.can_chat;
  const suggested = person.suggested_by !== null && person.suggested_by !== undefined;
  const matched = person.liked_me && person.my_kind === 'like';
  const url = links.data?.[paths[shown]] ?? null;
  const keys = person.keys;
  const western = person.match.system === 'western';
  const signs = (western ? [
    keys.rising_sign ? t('{0} rising', [t(SIGNS[keys.rising_sign - 1])]) : null,
    t('Sun in {0}', [t(SIGNS[keys.sun_sign - 1])]),
    t('Moon in {0}', [t(SIGNS[keys.moon_sign - 1])]),
  ] : [
    keys.lagna_rashi ? t('{0} rising', [t(RASHIS[keys.lagna_rashi - 1])]) : null,
    t('Moon in {0}', [t(RASHIS[Math.floor(keys.moon_pada / 9)])]),
    t('{0} star', [t(NAKSHATRAS[Math.floor(keys.moon_pada / 4)])]),
    manglik(chartFromKeys(keys)).isManglik ? t('Manglik') : t('Not Manglik'),
  ]).filter(Boolean) as string[];
  const patch = (change: object) => set((list) => (list ?? []).map((p) => (p.user_id === id ? { ...p, ...change } : p)));

  async function act(kind: 'like' | 'pass') {
    setNote(null);
    const before = person.my_kind;
    patch({ my_kind: kind });
    try {
      if (await decide(userId, person, kind)) { if (canChat) nav.go(`${base}/chats/${id}`); } else if (kind === 'pass') nav.back(discover);
    } catch { patch({ my_kind: before }); setNote(t('That could not be saved. Try again.')); }
  }
  async function suggest() {
    setNote(null);
    const on = !suggested;
    patch({ suggested_by: on ? '' : null });
    try { await setSuggestion(own, userId, id, on); } catch { patch({ suggested_by: on ? null : '' }); setNote(t('That could not be saved. Try again.')); }
  }

  return (
    <>
      <View style={styles.card}>
        {url ? <Image source={{ uri: url }} style={styles.fill} contentFit="cover" accessibilityLabel={t('Photo {0} of {1}', [shown + 1, paths.length])} /> : <Face person={{ display_name: person.display_name }} />}
        <View style={styles.cardText}>
          <Text accessibilityRole="header" style={styles.name}>{person.display_name}, {person.age}</Text>
          {summaryLines(person).map((x) => <Text key={x} style={styles.cardLine}>{x}</Text>)}
        </View>
      </View>
      {paths.length > 1 ? <Pills label={t('Photos')} options={paths.map((p, i) => [String(i), String(i + 1)] as const)} value={String(shown)} onChange={(v) => setShown(Number(v))} /> : null}
      {paths.length === 0 ? <Hint>{t('No photos yet. Photos appear once they have been checked.')}</Hint> : null}
      {note ? <ErrorText>{note}</ErrorText> : null}
      {thanks ? <Notice>{t('Thank you. Your report has been sent to our team.')}</Notice> : null}
      {!acting && suggested ? <Notice>{t('{0} suggested {1} for you.', [person.suggested_by || t('Family'), person.display_name])}</Notice> : null}
      {matched ? (
        canChat ? <Button label={acting ? t('Open the chat') : t('Open your chat')} onPress={() => nav.go(`${base}/chats/${id}`)} /> : <Hint>{t('{0} and {1} have matched.', [acting!.name, person.display_name])}</Hint>
      ) : !canLike ? (
        <Button kind={suggested ? 'outline' : 'primary'} label={suggested ? t('Suggested to {0}', [acting!.name]) : t('Suggest to {0}', [acting!.name])} onPress={suggest} />
      ) : (
        <View style={styles.actions}>
          <RoundButton label={t('Pass on {0}', [person.display_name])} mark="×" onPress={() => act('pass')} />
          <RoundButton label={t('Like {0}', [person.display_name])} mark="♥" on={person.my_kind === 'like'} onPress={() => act('like')} />
        </View>
      )}
      {person.my_kind === 'like' && !matched && !acting ? <Hint>{t('You liked {0}. If they like you back, you can chat.', [person.display_name])}</Hint> : null}
      <Heading>{western ? t('From their chart') : t('From their kundli')}</Heading>
      <ChipList items={signs} />
      <Why person={person} forName={acting?.name ?? null} />
      <View style={styles.tests}>
        <Ring total={person.match.total} max={person.match.max} size={84} />
        <View style={styles.grow}>
          <Heading>{western ? t('How your charts meet') : t('The eight tests')}</Heading>
          <Hint>{western ? (person.match.notes as string[]).map((n) => t(n)).join(' ') || t('Out of 100, from the signs of the Sun, Moon, Venus, Mars and rising sign in both charts.') : t(person.match.manglik.summary)}</Hint>
        </View>
      </View>
      <FactsList items={(person.match.kootas as any[]).map((k) => [`${t(k.name)}: ${t(testAbout(k.name))}`, `${k.score} / ${k.max}`])} />
      {acting ? null : <Button kind="link" label={t('Report or block {0}', [person.display_name])} onPress={() => setReporting(true)} />}
      {reporting ? <Report person={person} userId={userId} onCancel={() => setReporting(false)} onDone={(blocked) => {
        setReporting(false);
        if (blocked) { forgetDiscover(userId); nav.replace('/match'); } else setThanks(true);
      }} /> : null}
    </>
  );
}

/** Another person's full profile: photos, details, and how the two charts fit, test by test. */
export function PersonScreen() {
  const t = useT();
  const { base, state } = useActor();
  return <Screen><Back label={t('Vibe match')} to={state === 'self' ? '/match' : `${base}/discover`} /><Acting><PersonBody /></Acting></Screen>;
}

const styles = StyleSheet.create({
  grow: { flex: 1, gap: 2 },
  fill: { width: '100%', height: '100%' },
  card: { aspectRatio: 0.82, borderRadius: Radius.sheet, overflow: 'hidden', backgroundColor: Colors.raised },
  cardText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2, backgroundColor: 'rgba(42,31,61,0.62)' },
  name: { fontFamily: Fonts.display, fontSize: 26, color: '#fff' },
  cardLine: { fontFamily: Fonts.text, fontSize: 15, color: '#fff' },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.four },
  tests: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
