import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { saveOwnKeys, useMeetProfile } from '@/lib/meet-data';
import { whyLines } from '@/shared/web/src/lib/meet.js';

import { Ring } from './face';
import { Hint, Notice } from './ui';
import { FactsList, careSentence, testAbout } from './why';

/** How two charts fit: the score, what works, what to talk about, and every test. */
export function MatchResult({ match, name }: { match: any; name: string }) {
  const t = useT();
  const { good, care } = whyLines(match) as { good: any[]; care: any };
  const careText = careSentence(care, t);
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Ring total={match.total} max={match.max} size={84} />
        <View style={styles.grow}>
          <Text style={styles.bold}>{t('You and {0}: vibe score {1}/{2}', [name, match.total, match.max])} · {t(match.band)}</Text>
          <Hint>{match.system === 'western' ? `${t('Out of 100, from the signs of the Sun, Moon, Venus, Mars and rising sign in both charts.')} ${(match.notes as string[]).map((n) => t(n)).join(' ')}` : `${t('Out of 36 kundli points.')} ${t('18 is the traditional pass mark.')}`}</Hint>
        </View>
      </View>
      {good.map((k) => <Text key={k.name} style={styles.line}><Text style={styles.good}>✓ </Text><Text style={styles.bold}>{t(k.name)} {k.score} / {k.max}. </Text><Text style={styles.muted}>{t(testAbout(k.name))}</Text></Text>)}
      {careText ? <Notice><Text style={styles.bold}>{t('Talk about this.')} </Text>{careText}</Notice> : null}
      <FactsList items={(match.kootas as any[]).map((k) => [`${t(k.name)}: ${t(testAbout(k.name))}`, `${k.score} / ${k.max}`])} />
      <Hint>{t("Neither of you can see the other's date, time or place of birth. Only the result is shared.")}</Hint>
    </View>
  );
}

/** The signed-in person as one side of a match: their id, gender if they gave one, and their match keys. */
export function useMe() {
  const { session } = useAuth();
  const { self } = useAccount();
  const userId = session?.user.id ?? '';
  const meet = useMeetProfile(userId || null);
  const keys = useRemembered<any>(self && userId ? `ownKeys:${userId}` : null, () => saveOwnKeys(userId, self!.id), { maxAge: 12 * 3600 * 1000 });
  return { userId, self, me: keys.data ? { user_id: userId, gender: meet.data?.profile?.gender ?? null, keys: keys.data } : null, keysError: keys.error };
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1, gap: 2 },
  bold: { fontFamily: Fonts.textBold, fontSize: 16, lineHeight: 23, color: Colors.ink },
  line: { fontFamily: Fonts.text, fontSize: 16, lineHeight: 23, color: Colors.ink },
  good: { color: Colors.good, fontFamily: Fonts.textBold },
  muted: { color: Colors.muted },
});
