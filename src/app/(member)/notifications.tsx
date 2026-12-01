import { useEffect } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Back, Body, Button, Card, Hint, Screen, Strong, Tag, Title } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { SITE_URL } from '@/lib/config';
import { useT } from '@/lib/i18n';
import { useInbox } from '@/lib/inbox';
import { useNav } from '@/lib/nav';
import { formatDate } from '@/shared/web/src/lib/format.js';

type Kind = { title: string; hint: string; to: (n: { actor_id: string | null }) => string; nobody?: string };
const KINDS: Record<string, Kind> = {
  match: { title: 'You and {0} matched', hint: 'You both liked each other. Say hello.', to: (n) => `/chats/${n.actor_id}` },
  invite_accepted: { title: '{0} accepted your invite', hint: 'See how your charts fit.', to: () => '/invite' },
  photo_approved: { title: 'Your photo was approved', hint: 'Other people can see it now.', to: () => '/me' },
  family_joined: { title: '{0} joined as your family helper', hint: 'Choose what they can do, or pause them, at any time.', to: () => '/family', nobody: 'A family member' },
  family_suggested: { title: '{0} suggested someone for you', hint: 'Open Vibe match to see who.', to: () => '/match', nobody: 'A family member' },
  photo_rejected: { title: 'A photo was not approved', hint: 'Photos need to show you clearly. Choose another one.', to: () => '/me' },
};

function NoteRow({ title, hint, when, fresh, onPress }: { title: string; hint: string; when?: string; fresh: boolean; onPress: () => void }) {
  const t = useT();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => [styles.row, fresh && styles.fresh, pressed && styles.pressed]}>
      <View style={styles.grow}><Strong>{title}</Strong><Hint>{hint}</Hint></View>
      {fresh ? <Tag kind="focus" label={t('New')} /> : when ? <Hint>{when}</Hint> : null}
    </Pressable>
  );
}

/** Everything waiting for the person, newest first. Opening the screen marks it as seen. */
export default function Notifications() {
  const t = useT();
  const nav = useNav();
  const { unread, unseen, notifications, review, markRead } = useInbox();
  useEffect(() => { if (unseen > 0) markRead(); }, [unseen, markRead]);
  const empty = !unread && notifications.length === 0 && !(review?.photos || review?.reports);
  const admin = () => { Linking.openURL(`${SITE_URL}/admin`); }; // the admin portal lives on the website
  const day = (iso: string) => (formatDate as (iso: string, opts: object) => string)(iso, { day: 'numeric', month: 'short' });
  return (
    <Screen>
      <Back label={t("Today's vibe")} to="/today" />
      <Title>{t('Notifications')}</Title>
      <Hint>{t('New matches, accepted invites and photo reviews.')}</Hint>
      {empty ? (
        <Card><Body>{t('Nothing new yet. When someone likes you back or accepts your invite, you will see it here.')}</Body><Button label={t('Go to Vibe match')} onPress={() => nav.replace('/match')} /></Card>
      ) : (
        <>
          {review?.photos ? <NoteRow fresh title={`${review.photos} photos waiting for review`} hint="Open the admin portal on the website to approve or reject them." onPress={admin} /> : null}
          {review?.reports ? <NoteRow fresh title={`${review.reports} open reports`} hint="Open the admin portal on the website to read them." onPress={admin} /> : null}
          {unread ? <NoteRow fresh title={t('{0} new messages', [unread])} hint={t('Open your chats to read them.')} onPress={() => nav.replace('/chats')} /> : null}
          {notifications.map((n) => {
            const kind = KINDS[n.kind];
            if (!kind) return null;
            return <NoteRow key={n.id} fresh={!n.read} title={t(kind.title, [n.actor_name ?? t(kind.nobody ?? 'Someone')])} hint={t(kind.hint)} when={day(n.created_at)} onPress={() => nav.go(kind.to(n))} />;
          })}
        </>
      )}
      <Hint>{t('These show only while vibesettinz is open. We do not send emails or phone alerts.')}</Hint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, padding: Spacing.three },
  fresh: { borderColor: Colors.accent },
  pressed: { backgroundColor: Colors.raised },
  grow: { flex: 1, gap: 2 },
});
