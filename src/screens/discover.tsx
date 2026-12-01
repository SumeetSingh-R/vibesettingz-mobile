import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Face, Ring } from '@/components/face';
import { Dialog } from '@/components/form';
import { Body, Button, Card, ErrorText, Heading, Hint, Loading, Pills, Row, Screen, Strong, Tag, Title } from '@/components/ui';
import { Why, summaryLines } from '@/components/why';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { Acting, useActor } from '@/lib/acting';
import { useT } from '@/lib/i18n';
import { decide, setSuggestion, useDiscover, useMeetProfile } from '@/lib/meet-data';
import { useNav } from '@/lib/nav';

/** A round button: pass, like, or suggest. */
export function RoundButton({ label, mark, on = false, small = false, onPress }: { label: string; mark: string; on?: boolean; small?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress} style={({ pressed }) => [styles.round, small && styles.roundSmall, on && styles.roundOn, pressed && styles.dim]}>
      <Text style={[styles.mark, small && styles.markSmall, on && styles.markOn]}>{mark}</Text>
    </Pressable>
  );
}

function Deck({ userId, me, selfId }: { userId: string; me: any; selfId: string | null }) {
  const t = useT();
  const nav = useNav();
  const { own, acting, base } = useActor();
  const { data: people, error, set } = useDiscover(userId, me, selfId, Boolean(acting));
  const canLike = !acting || acting.can_like; // a helper without this can only suggest
  const [skipped, setSkipped] = useState<Set<string>>(() => new Set());
  const [view, setView] = useState<'swipe' | 'browse'>('swipe');
  const [everyone, setEveryone] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [matched, setMatched] = useState<any | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  if (error) return <ErrorText>{t(error)}</ErrorText>;
  if (!people) return <Loading label={t('Finding people…')} />;

  const shown = people.filter((p) => everyone || p.fit.fits);
  const isSuggested = (p: any) => p.suggested_by !== null && p.suggested_by !== undefined;
  const queue = shown.filter((p) => !p.my_kind && (canLike || (!skipped.has(p.user_id) && !isSuggested(p))));
  const current = queue[0] ?? null;
  const open = view === 'swipe' ? current : shown.find((p) => p.user_id === openId) ?? shown[0] ?? null;
  const patch = (id: string, change: object) => set((list) => (list ?? []).map((p) => (p.user_id === id ? { ...p, ...change } : p)));

  async function act(person: any, kind: 'like' | 'pass') {
    setActionError(null);
    const before = person.my_kind;
    patch(person.user_id, { my_kind: kind });
    try { if (await decide(userId, person, kind)) setMatched(person); } catch { patch(person.user_id, { my_kind: before }); setActionError(t('That could not be saved. Try again.')); }
  }
  async function suggest(person: any) {
    setActionError(null);
    const before = person.suggested_by ?? null;
    const on = !isSuggested(person);
    patch(person.user_id, { suggested_by: on ? '' : null });
    try { await setSuggestion(own, userId, person.user_id, on); } catch { patch(person.user_id, { suggested_by: before }); setActionError(t('That could not be saved. Try again.')); }
  }
  const suggestedTag = (p: any) => (!acting && isSuggested(p) ? <Tag kind="focus" label={t('{0} suggests', [p.suggested_by || t('Family')])} /> : null);
  const hidden = people.length - people.filter((p) => p.fit.fits).length;

  return (
    <>
      <Pills label={t('View')} options={[['swipe', t('Swipe')], ['browse', t('Browse all')]] as const} value={view} onChange={setView} />
      <Row>
        <Hint>{everyone ? t('{0} people', [people.length]) : t('{0} people fit your filters', [shown.length])}</Hint>
        {hidden > 0 || everyone ? <Button kind="link" label={everyone ? t('Only my filters') : t('Show everyone')} onPress={() => setEveryone(!everyone)} /> : null}
        {acting ? null : <Button kind="link" label={t('Change my filters')} onPress={() => nav.go('/me/preferences')} />}
      </Row>
      {actionError ? <ErrorText>{actionError}</ErrorText> : null}
      {people.length === 0 ? (
        <Card><Heading>{t('Nobody here yet')}</Heading><Body>{t('You are among the first. People appear here as they set up their profiles.')}</Body></Card>
      ) : view === 'swipe' ? (current ? (
        <>
          <View style={styles.card} accessibilityLabel={`${current.display_name}, ${current.age}`}>
            <Face person={current} />
            <View style={styles.cardText}>
              <Text style={styles.name}>{current.display_name}, {current.age}</Text>
              {summaryLines(current).map((x) => <Text key={x} style={styles.cardLine}>{x}</Text>)}
              {suggestedTag(current)}
            </View>
          </View>
          <Card style={styles.score}>
            <Ring total={current.match.total} max={current.match.max} size={84} />
            <View style={styles.grow}><Strong>{t(current.match.band)}</Strong><Hint>{t('Fits {0} of your {1} preferences', [current.fit.passed, current.fit.checks.length])}</Hint></View>
          </Card>
          {canLike ? (
            <View style={styles.actions}>
              <RoundButton label={t('Pass on {0}', [current.display_name])} mark="×" onPress={() => act(current, 'pass')} />
              <RoundButton label={t('Like {0}', [current.display_name])} mark="♥" on onPress={() => act(current, 'like')} />
            </View>
          ) : (
            <View style={styles.actions}>
              <RoundButton label={t('Skip {0}', [current.display_name])} mark="×" onPress={() => setSkipped((old) => new Set(old).add(current.user_id))} />
              <Button label={t('Suggest to {0}', [acting!.name])} onPress={() => suggest(current)} />
            </View>
          )}
        </>
      ) : (
        <Card>
          <Heading>{t("You've seen everyone who fits")}</Heading>
          <Body>{t('Widen your filters to meet more people, or browse the full list.')}</Body>
          <Button label={t('Browse everyone')} onPress={() => setView('browse')} />
          {acting ? null : <Button kind="outline" label={t('Change my filters')} onPress={() => nav.go('/me/preferences')} />}
        </Card>
      )) : (
        <View style={styles.list}>
          {shown.map((p) => (
            <View key={p.user_id} style={[styles.person, open?.user_id === p.user_id && styles.personOn]}>
              <Pressable accessibilityRole="button" accessibilityState={{ selected: open?.user_id === p.user_id }} onPress={() => setOpenId(p.user_id)} style={styles.personOpen}>
                <Face person={p} size={56} />
                <View style={styles.grow}>
                  <Strong>{p.display_name}, {p.age}</Strong>
                  {summaryLines(p).map((x) => <Hint key={x}>{x}</Hint>)}
                  <Tag kind="you" label={`${t('Vibe score {0}/{1}', [p.match.total, p.match.max])} · ${t(p.match.band)}`} />
                  {suggestedTag(p)}
                </View>
              </Pressable>
              {canLike
                ? <RoundButton small on={p.my_kind === 'like'} label={t('Like {0}', [p.display_name])} mark="♥" onPress={() => act(p, p.my_kind === 'like' ? 'pass' : 'like')} />
                : <RoundButton small on={isSuggested(p)} label={t('Suggest {0} to {1}', [p.display_name, acting!.name])} mark="★" onPress={() => suggest(p)} />}
            </View>
          ))}
        </View>
      )}
      {open && people.length > 0 ? <Why person={open} link base={base} forName={acting?.name ?? null} /> : null}
      {matched ? (
        <Dialog visible onClose={() => setMatched(null)}>
          <View style={styles.center}><Face person={matched} size={112} /></View>
          <Heading style={styles.centerText}>{t("It's a match!")}</Heading>
          <Body style={styles.centerText}>{acting ? t('{0} and {1} liked each other. Their vibe score is {2}/{3}.', [acting.name, matched.display_name, matched.match.total, matched.match.max]) : t('You and {0} liked each other. Your vibe score is {1}/{2}.', [matched.display_name, matched.match.total, matched.match.max])}</Body>
          {!acting || acting.can_chat ? <Button label={t('Say hello')} onPress={() => { const id = matched.user_id; setMatched(null); nav.go(`${base}/chats/${id}`); }} /> : null}
          <Button kind="link" label={t('Keep looking')} onPress={() => setMatched(null)} />
        </Dialog>
      ) : null}
    </>
  );
}

function Body2() {
  const t = useT();
  const nav = useNav();
  const { userId, acting } = useActor();
  const { self } = useAccount();
  const meet = useMeetProfile(userId);
  if (meet.error) return <ErrorText>{t(meet.error)}</ErrorText>;
  if (!meet.data) return <Loading label={t('Loading…')} />;
  if (!meet.data.profile && acting) {
    return (
      <>
        <Title>{t('{0} has not set up a profile yet', [acting.name])}</Title>
        <Body>{t('They need to add their own details and photos first. Then you can look for matches together.')}</Body>
        <Button label={t('Back to family')} onPress={() => nav.replace('/family')} />
      </>
    );
  }
  if (!meet.data.profile) {
    return (
      <>
        <Title>{t('Meet people who fit your kundli')}</Title>
        <Body>{t('Set up the profile other people will see, then come back here to find your matches.')}</Body>
        <Button label={t('Set up my profile')} onPress={() => nav.go('/me')} />
      </>
    );
  }
  return <Deck userId={userId} me={meet.data.profile} selfId={self?.id ?? null} />;
}

/** Meet people: one card at a time, or the whole list, best match first. */
export function DiscoverScreen({ tabs = false }: { tabs?: boolean }) {
  return <Screen tabs={tabs}><Acting><Body2 /></Acting></Screen>;
}

const styles = StyleSheet.create({
  grow: { flex: 1, gap: 2 },
  card: { aspectRatio: 0.82, borderRadius: Radius.sheet, overflow: 'hidden', backgroundColor: Colors.raised, justifyContent: 'flex-end' },
  cardText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2, backgroundColor: 'rgba(42,31,61,0.62)' },
  name: { fontFamily: Fonts.display, fontSize: 26, color: '#fff' },
  cardLine: { fontFamily: Fonts.text, fontSize: 15, color: '#fff' },
  score: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  actions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: Spacing.four },
  round: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.line },
  roundSmall: { width: 48, height: 48, borderRadius: 24 },
  roundOn: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  mark: { fontSize: 30, lineHeight: 34, color: Colors.muted, fontFamily: Fonts.textBold },
  markSmall: { fontSize: 20, lineHeight: 24 },
  markOn: { color: '#fff' },
  dim: { opacity: 0.6 },
  list: { gap: Spacing.two },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, padding: Spacing.two },
  personOn: { borderColor: Colors.accent, backgroundColor: Colors.raised },
  personOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
});
